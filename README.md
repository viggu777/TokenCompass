# TokenCompass

TokenCompass is a free LLM cost optimizer for engineering teams and founders who picked a frontier model at launch and never revisited the bill. A visitor describes their workload in plain English (or enters it manually), reviews the extracted fields, and instantly gets a deterministic breakdown of current spend, cheaper eligible models, and savings from downgrade, prompt caching, batch pricing, and routing — with every price traced to an official provider page.

**Live app:** https://token-compass.vercel.app/
**Repository:** https://github.com/viggu777/TokenCompass

## Screenshots

![Homepage hero with worked example and live catalog snapshot](screenshots/01-homepage.png)

![Plain-English intake with extracted fields and provenance badges](screenshots/02-ai-intake.png)

![Results dashboard with headline savings and lever contribution chart](screenshots/03-results.png)

![Public shareable report page](screenshots/04-report.png)

**Demo video:** TODO_ADD_DEMO_VIDEO_LINK — a 2–3 minute screen recording of the live site (homepage → AI intake → review/edit → results → saved shareable report), recorded from the deployed URL.

## What it does

1. **Plain-English intake (the only LLM use).** Groq extracts structured workload lines through a strict JSON schema. Every field carries provenance — `explicit`, `inferred`, or `missing` — and is validated with Zod plus a catalog-consistency check. The user reviews and edits everything before any cost is calculated. If the LLM fails, times out, or returns invalid data, the tool falls back to manual entry and works fully with AI off. See `PROMPTS.md`.
2. **Deterministic cost engine.** Pure TypeScript, no LLM math. Levers are applied sequentially to avoid double-counting: model downgrade → routing (20% disclosed scenario) → prompt caching → batch pricing. Meterline's flat 20% committed-capacity discount is shown separately as a labelled hypothetical. See `src/lib/engine/costEngine.ts`.
3. **Verified catalog.** 18 models — flagship, mid-tier, and economy for each of OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq-hosted open-weight providers. Every price, official source URL, and checked date is in `PRICING_SOURCES.md`; task-specific quality tiers with evidence are in `MODEL_TIERS.md`. Prices or levers that could not be verified on an official page are disabled and labelled, never estimated.
4. **Shareable reports.** Each calculation can be saved to Supabase and gets a public `/report/[slug]` URL with a dynamically generated Open Graph image showing the savings figure. Public snapshots contain models, volumes, and savings only — never email or company details (enforced by strict schemas).
5. **Lead capture.** After seeing results, users may optionally submit email (plus company, role, and spend band) to receive their report link by email via Resend. No login is required anywhere.
6. **Abuse and cost protection.** Per-IP rate limiting on the intake and lead endpoints (atomic Supabase RPCs), a 4,000-character input cap, a 12-second provider timeout, and a hard $5/day application-side LLM budget reservation — so a visitor cannot run up more than $5/day on the LLM key. When the cap is hit, AI intake pauses and manual entry keeps working.

## Quick start

Prerequisites: Node.js 20+, npm.

```bash
git clone https://github.com/viggu777/TokenCompass.git
cd TokenCompass
npm install
cp .env.example .env.local   # then fill in real values (never commit .env.local)
```

Database (Supabase): create a project, then run `supabase/migrations/202612200001_init.sql` in the SQL Editor. It creates the tables, Row Level Security, `service_role` grants, and the atomic rate-limit/budget RPCs.

Run locally:

```bash
npm run dev        # http://localhost:3000 (webpack build — see note below)
```

Checks:

```bash
npm run lint
npm run typecheck
npm test           # Vitest, 64 tests (see TESTS.md)
npm run build      # production build (turbopack)
```

> **Local vs CI build note:** the production build (`next build`, used by Vercel and CI) uses turbopack. Local `next dev` uses `--webpack` because this development machine's Windows Application Control blocks unsigned native binaries (including the SWC/turbopack and Vitest natives); the same suite is executed and verified in Linux CI on GitHub Actions.

Deploy (Vercel): import the repository, set every environment variable below for Production, apply the Supabase migration, then deploy. After changing environment variables, redeploy — they only apply to new deployments.

### Environment variables

| Variable | Purpose | Exposure |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Canonical app URL used in report/lead links | Public (non-secret) |
| `SUPABASE_URL` | Supabase project URL | Server-only |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side database access for reports/leads/RPCs | **Secret — server only** |
| `GROQ_API_KEY` | Plain-English extraction calls | **Secret — server only** |
| `GROQ_MODEL` | Verified Groq model ID for extraction (e.g. `openai/gpt-oss-20b`) | Server-only |
| `RESEND_API_KEY` | Transactional email with the report link | **Secret — server only** |
| `RESEND_FROM_EMAIL` | From address for report emails | Server-only |
| `HMAC_SECRET` | Secret for hashing client IPs in rate limiting | **Secret — server only** |
| `LLM_DAILY_BUDGET_USD` | Hard daily LLM spend cap in USD (default `5`) | Server-only |

No secrets are committed to this repository, and no LLM call is made from the browser — all provider calls go through server routes.

## Decisions

1. **Deterministic engine, LLM only at intake.** Cost calculation and recommendations are pure, testable TypeScript. The LLM only extracts workload facts with `explicit`/`inferred`/`missing` provenance, validated three ways (strict JSON schema → Zod → catalog check). This keeps every number reproducible and auditable, and keeps AI out of the math entirely.
2. **Sequential lever order to prevent double-counting.** Downgrade first (you cannot save caching costs on a model you are replacing), then routing, then caching on the already-chosen model, then batch on the eligible share. Contributions reconcile exactly to baseline minus optimised total — proven by a dedicated engine test.
3. **Disable unverified levers instead of estimating them.** Provider cache/batch semantics differ wildly (peak/off-peak, short/long context, implicit caching). Where an official price or minimum could not be verified, that saving is shown as unavailable rather than guessed.
4. **Supabase through its REST/RPC API with plain `fetch` (server-side only), no SDK.** No public tables are exposed: Row Level Security denies anon access, the `service_role` key never reaches the client, and rate limiting plus the daily LLM budget are enforced with atomic Postgres RPCs instead of racy in-memory counters.
5. **Missing values block calculation only for core inputs.** Model, requests, and token counts must be user-confirmed before calculating (placeholders are never silently used). Quality and cache/batch shares have safe displayed defaults the user has just reviewed, so they do not block. A **✓ Use this value** button lets users confirm a shown value as-is, since re-selecting the same dropdown option fires no change event.
6. **One bounded LLM call, one narrow retry.** 12-second timeout, 4,000 output-token ceiling (raised after the reasoning model intermittently exhausted 1,200 tokens and the provider returned HTTP 400), temperature 0, and exactly one retry only for provider-side HTTP 400 generation rejection. Everything else fails closed to manual entry.

## Project documents

- `ARCHITECTURE.md` — system design, data flow, stack justification, cost/latency bounds, scaling to 10,000 reports/day
- `BUILD_LOG.md` — day-by-day build log (6 entries)
- `RETRO.md` — retrospective: hardest bug, reversed decision, prompt evolution, AI-tool use, self-rating
- `TESTS.md` — every automated test, what it covers, how to run it
- `PRICING_SOURCES.md` — every engine price with official URL and checked date
- `MODEL_TIERS.md` — quality tiers per task type with sources and judgment notes
- `PROMPTS.md` — full intake prompt, output schema, and design rationale
- `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md` — go-to-market, unit economics, metrics, customer conversations, and landing copy

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Zod · Supabase Postgres · Groq (server-side extraction only) · Resend · Vitest · GitHub Actions · Vercel
