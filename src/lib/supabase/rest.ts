/**
 * Minimal Supabase PostgREST client (server-only).
 *
 * Uses fetch directly instead of the Supabase SDK: edge-compatible (the
 * Open Graph route runs there), zero extra dependencies, and every query
 * is explicit. Credentials come from SUPABASE_URL +
 * SUPABASE_SERVICE_ROLE_KEY (server-only env, never NEXT_PUBLIC_).
 * Only server modules may import this file.
 */
import {
  publicReportSummarySchema,
  type PublicReportSummary,
} from "../validation/report";

export interface SupabaseConfig {
  url: string;
  serviceKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url: url.replace(/\/$/, ""), serviceKey };
}

function headers(config: SupabaseConfig, extra?: Record<string, string>) {
  return {
    apikey: config.serviceKey,
    Authorization: `Bearer ${config.serviceKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function request(
  config: SupabaseConfig,
  path: string,
  init: RequestInit,
): Promise<Response> {
  return fetch(`${config.url}${path}`, {
    ...init,
    headers: { ...headers(config), ...(init.headers as Record<string, string>) },
  });
}

export interface ReportInsertRow {
  public_slug: string;
  public_snapshot: PublicReportSummary;
  baseline_monthly_usd: number;
  optimized_monthly_usd: number;
  meterline_monthly_usd: number;
  catalog_version: string;
  engine_version: string;
}

export async function insertReport(
  config: SupabaseConfig,
  row: ReportInsertRow,
): Promise<void> {
  const response = await request(config, "/rest/v1/reports", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!response.ok) {
    throw new Error(`Failed to save report (HTTP ${response.status}).`);
  }
}

export interface StoredReport {
  id: string;
  snapshot: PublicReportSummary;
}

export async function getReportBySlug(
  config: SupabaseConfig,
  slug: string,
): Promise<StoredReport | null> {
  const query = `/rest/v1/reports?select=id,public_snapshot&public_slug=eq.${encodeURIComponent(slug)}`;
  const response = await request(config, query, { method: "GET" });
  if (!response.ok) {
    throw new Error(`Failed to load report (HTTP ${response.status}).`);
  }
  const rows = (await response.json()) as Array<{
    id: string;
    public_snapshot: unknown;
  }>;
  const first = rows[0];
  if (!first) return null;
  const parsed = publicReportSummarySchema.safeParse(first.public_snapshot);
  if (!parsed.success) {
    throw new Error("Stored report snapshot failed validation.");
  }
  return { id: first.id, snapshot: parsed.data };
}

export interface LeadInsert {
  reportId: string;
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: string;
}

export async function findLead(
  config: SupabaseConfig,
  reportId: string,
  email: string,
): Promise<boolean> {
  const query = `/rest/v1/leads?select=id&report_id=eq.${reportId}&email=eq.${encodeURIComponent(email)}`;
  const response = await request(config, query, { method: "GET" });
  if (!response.ok) {
    throw new Error(`Failed to check lead (HTTP ${response.status}).`);
  }
  const rows = (await response.json()) as unknown[];
  return rows.length > 0;
}

export async function insertLead(
  config: SupabaseConfig,
  lead: LeadInsert,
): Promise<void> {
  const response = await request(config, "/rest/v1/leads", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      report_id: lead.reportId,
      email: lead.email,
      company_name: lead.companyName ?? null,
      role: lead.role ?? null,
      monthly_spend_band: lead.monthlySpendBand ?? null,
    }),
  });
  if (!response.ok) {
    throw new Error(`Failed to save lead (HTTP ${response.status}).`);
  }
}

async function callBooleanRpc(
  config: SupabaseConfig,
  fn: string,
  args: Record<string, unknown>,
): Promise<boolean> {
  const response = await request(config, `/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(args),
  });
  if (!response.ok) {
    throw new Error(`Database function ${fn} failed (HTTP ${response.status}).`);
  }
  return (await response.json()) === true;
}

/** Atomic fixed-window rate limit. Returns true when allowed. */
export function rpcCheckRateLimit(
  config: SupabaseConfig,
  ipHash: string,
  endpoint: string,
  windowSeconds: number,
  maxRequests: number,
): Promise<boolean> {
  return callBooleanRpc(config, "check_rate_limit", {
    p_ip_hash: ipHash,
    p_endpoint: endpoint,
    p_window_seconds: windowSeconds,
    p_max_requests: maxRequests,
  });
}

/** Atomic daily-budget reservation. Returns true when it fits the cap. */
export function rpcReserveLlmBudget(
  config: SupabaseConfig,
  requestId: string,
  reserveUsd: number,
  capUsd: number,
): Promise<boolean> {
  return callBooleanRpc(config, "reserve_llm_budget", {
    p_request_id: requestId,
    p_reserve_usd: reserveUsd,
    p_cap_usd: capUsd,
  });
}

/** Reconcile a reservation with actual provider usage (idempotent). */
export function rpcReconcileLlmBudget(
  config: SupabaseConfig,
  requestId: string,
  actualUsd: number,
): Promise<boolean> {
  return callBooleanRpc(config, "reconcile_llm_budget", {
    p_request_id: requestId,
    p_actual_usd: actualUsd,
  });
}
