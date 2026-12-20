-- TokenCompass initial schema (Prompts 8/9).
-- Apply in the Supabase SQL Editor (whole file) or via Supabase CLI migration.
-- Access model: RLS enabled everywhere with NO anon/authenticated policies.
-- The server-only service-role key bypasses RLS; browser/anon clients can
-- never read leads, counters, or arbitrary reports directly.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- reports: PII-free public snapshots only (single source for sharing)
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  public_slug text not null unique,
  public_snapshot jsonb not null,
  baseline_monthly_usd numeric not null,
  optimized_monthly_usd numeric not null,
  meterline_monthly_usd numeric not null,
  catalog_version text not null,
  engine_version text not null,
  created_at timestamptz not null default now()
);

create index if not exists reports_created_at_idx
  on public.reports (created_at desc);

-- ---------------------------------------------------------------------------
-- leads: private. Never joined into public report queries.
-- ---------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  created_at timestamptz not null default now(),
  unique (report_id, email)
);

-- ---------------------------------------------------------------------------
-- security_counters: hashed-IP rate limiting (raw IPs are never stored)
-- ---------------------------------------------------------------------------
create table if not exists public.security_counters (
  ip_hash text not null,
  endpoint text not null,
  window_start timestamptz not null,
  request_count integer not null default 0,
  primary key (ip_hash, endpoint, window_start)
);

-- ---------------------------------------------------------------------------
-- LLM budget: atomic reservation + reconciliation against a daily cap.
-- Effective spend for the UTC day = reserved_usd + actual_usd.
-- ---------------------------------------------------------------------------
create table if not exists public.llm_daily_budget (
  day date primary key,
  reserved_usd numeric not null default 0,
  actual_usd numeric not null default 0
);

create table if not exists public.llm_budget_reservations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  day date not null,
  reserved_usd numeric not null,
  actual_usd numeric,
  created_at timestamptz not null default now()
);

-- Grants: tables created via SQL Editor are owned by postgres; the
-- service_role (used only by our server) still needs explicit privileges.
grant select, insert, update, delete
  on public.reports, public.leads, public.security_counters,
     public.llm_daily_budget, public.llm_budget_reservations
  to service_role;

grant execute on function public.check_rate_limit(text, text, integer, integer) to service_role;
grant execute on function public.reserve_llm_budget(uuid, numeric, numeric) to service_role;
grant execute on function public.reconcile_llm_budget(uuid, numeric) to service_role;

-- Row Level Security: deny anon/authenticated entirely (no policies created).
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.security_counters enable row level security;
alter table public.llm_daily_budget enable row level security;
alter table public.llm_budget_reservations enable row level security;

-- ---------------------------------------------------------------------------
-- RPC: atomic rate-limit check-and-increment for one fixed window.
-- Returns true when the request is allowed (counter incremented).
-- ---------------------------------------------------------------------------
create or replace function public.check_rate_limit(
  p_ip_hash text,
  p_endpoint text,
  p_window_seconds integer,
  p_max_requests integer
) returns boolean
language plpgsql
as $$
declare
  v_window_start timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_count integer;
begin
  insert into public.security_counters (ip_hash, endpoint, window_start, request_count)
  values (p_ip_hash, p_endpoint, v_window_start, 0)
  on conflict (ip_hash, endpoint, window_start) do nothing;

  select request_count into v_count
  from public.security_counters
  where ip_hash = p_ip_hash and endpoint = p_endpoint and window_start = v_window_start
  for update;

  if v_count >= p_max_requests then
    return false;
  end if;

  update public.security_counters
  set request_count = request_count + 1
  where ip_hash = p_ip_hash and endpoint = p_endpoint and window_start = v_window_start;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: reserve daily LLM budget atomically (row lock on the day row).
-- Returns true when the reservation fits under the cap.
-- ---------------------------------------------------------------------------
create or replace function public.reserve_llm_budget(
  p_request_id uuid,
  p_reserve_usd numeric,
  p_cap_usd numeric
) returns boolean
language plpgsql
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_reserved numeric;
  v_actual numeric;
begin
  insert into public.llm_daily_budget (day, reserved_usd, actual_usd)
  values (v_day, 0, 0)
  on conflict (day) do nothing;

  select reserved_usd, actual_usd into v_reserved, v_actual
  from public.llm_daily_budget
  where day = v_day
  for update;

  if (v_reserved + v_actual + p_reserve_usd) > p_cap_usd then
    return false;
  end if;

  insert into public.llm_budget_reservations (request_id, day, reserved_usd)
  values (p_request_id, v_day, p_reserve_usd);

  update public.llm_daily_budget
  set reserved_usd = reserved_usd + p_reserve_usd
  where day = v_day;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: reconcile a reservation against actual provider usage.
-- Idempotent per request_id: a second reconcile is a no-op returning false.
-- ---------------------------------------------------------------------------
create or replace function public.reconcile_llm_budget(
  p_request_id uuid,
  p_actual_usd numeric
) returns boolean
language plpgsql
as $$
declare
  v_reservation record;
begin
  select * into v_reservation
  from public.llm_budget_reservations
  where request_id = p_request_id
  for update;

  if not found or v_reservation.actual_usd is not null then
    return false;
  end if;

  update public.llm_budget_reservations
  set actual_usd = p_actual_usd
  where request_id = p_request_id;

  update public.llm_daily_budget
  set reserved_usd = greatest(reserved_usd - v_reservation.reserved_usd, 0),
      actual_usd = actual_usd + p_actual_usd
  where day = v_reservation.day;

  return true;
end;
$$;
