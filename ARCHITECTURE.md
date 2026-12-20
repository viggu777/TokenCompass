# ARCHITECTURE.md — TokenCompass

> **Working product name:** TokenCompass  
> **Project:** Free LLM workload cost optimizer for Meterline  
> **Status:** Proposed implementation architecture; update this document when an implementation decision changes.

## 1. Product goal

TokenCompass helps engineering leads and founders understand what their current LLM workloads cost, compare defensible lower-cost model choices, and estimate savings from prompt caching, batch processing, request routing, and Meterline committed capacity.

The product must be useful before asking for an email address. A visitor can enter one or more workloads manually or describe them in plain English, review the extracted values, see a deterministic cost analysis, and receive a public report URL. Email is requested only after the report is visible.

The MVP supports at least six providers required by the brief: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and one hosted open-weight model provider (Groq is the proposed hosted provider). Each provider must have a flagship, mid-tier, and smallest/economy option in the checked model catalog. Exact model IDs, prices, benchmark evidence, and checked dates belong in the versioned catalog and the required `MODEL_TIERS.md` / `PRICING_SOURCES.md`; they must not be guessed or fetched dynamically during a user calculation.

## 2. Architecture principles

1. **Deterministic financial math:** The LLM only extracts workload fields. Pricing, tier eligibility, recommendations, and savings are ordinary tested TypeScript.
2. **Review before calculation:** Plain-English extraction creates a draft. Users must be able to inspect and edit it before running the cost engine. Every extracted field is labelled explicit, inferred, or missing.
3. **No invented workload facts:** Unknown values remain missing and must be supplied by the user. The system must not silently assume request counts or token counts.
4. **Traceable numbers:** Every model price has an official source URL, checked date, unit, cache/batch rules, and a catalog version. Every model/task tier has a public benchmark, leaderboard, or provider-doc reference and a judgement note.
5. **Privacy by default:** No account is required. Public reports contain workload volumes, models, assumptions, and savings, but never email, company name, or other lead details.
6. **Safe failure:** If AI, email, database, or a provider feature is unavailable, explain the limitation. Manual workload entry and deterministic calculation remain usable when AI is off.
7. **Small MVP first:** No bonus feature until all six required MVP features work end to end.

## 3. Technology choices

| Layer | Choice | Reason |
|---|---|---|
| Web framework | Next.js App Router | One deployable application for landing pages, server-rendered public reports, API route handlers, and dynamic Open Graph images. It matches the project's existing Next.js/full-stack experience. |
| Language | TypeScript | The assignment strongly prefers it. Typed workload, pricing, and calculation contracts reduce errors in financial logic and provider-specific pricing rules. |
| UI | React + Tailwind CSS | Fast custom UI without a prebuilt dashboard template. Build accessible form controls and result components specifically for this product. |
| Validation | Zod | Runtime validation for browser input, API payloads, LLM responses, and persisted report data. TypeScript types alone do not validate untrusted runtime data. |
| Database | Supabase Postgres | Relational lead/report storage plus JSONB for versioned report snapshots. No authentication product is needed for this no-login MVP. Use server-only credentials. |
| Intake LLM | Groq API, proposed model `openai/gpt-oss-20b` | Hosted open-weight model with documented strict JSON-schema output. The endpoint is called only from the server. If unavailable or over budget, manual entry remains available. |
| Transactional email | Resend | Sends the saved report URL after the user submits an email. Email failure must not invalidate the generated report. |
| Hosting | Vercel | Native Next.js deployment, HTTPS, preview deployments, and serverless route handlers. |
| Tests | Vitest + Testing Library | Fast unit tests for the pure cost engine, schemas, and important UI behaviour. |
| CI | GitHub Actions | Run lint, type-check, and tests on pushes to `main` and pull requests. |

### Stack trade-offs

- **Next.js instead of a separate React + Express deployment:** the app needs server-side public report rendering and dynamic Open Graph images as well as API endpoints. One Next.js deployment reduces integration and hosting work. A separate service can be introduced if traffic or workload isolation later requires it.
- **TypeScript instead of plain JavaScript:** the resume demonstrates JavaScript, React, MERN, APIs, and Next.js experience; TypeScript is an additional learning step, but it is justified for pricing contracts, unions, and testable calculation inputs. Keep the type system straightforward and do not add complex abstractions for their own sake.
- **Supabase Postgres instead of MongoDB:** reports are JSON snapshots, but leads, rate-limit counters, and daily budget reservations have relational constraints and benefit from atomic database operations. This also satisfies the brief's supported-backend requirement. The free Supabase project can pause after a week of inactivity, so verify that the project is active before evaluator testing or choose a paid/always-on alternative if that becomes a risk.
- **Groq only for intake:** the brief explicitly says the LLM is required only for plain-English extraction. There is no reason to use an LLM for arithmetic, price lookups, or model ranking. Strict output reduces formatting errors but does not replace server-side semantic validation.
- **Static, versioned price catalog instead of live provider scraping:** scraping during calculation could fail, change a result mid-session, or introduce unreviewed rates. A dated catalog makes every report reproducible and auditable. Prices must be rechecked manually against official provider pages before submission.

## 4. High-level system diagram

```mermaid
flowchart TD
    Visitor[Visitor] --> Landing[Next.js landing + workload builder]
    Landing --> Draft[Browser draft state + localStorage]
    Draft --> Manual[Manual workload editor]
    Draft --> ParseAPI[POST /api/intake/parse]
    ParseAPI --> Guard[Input length + IP rate limit + daily LLM budget]
    Guard --> Groq[Groq structured-output API]
    Groq --> Zod[Zod schema + semantic validation]
    Zod --> Review[Review/edit extracted fields]
    Manual --> Review
    Review --> ComputeAPI[POST /api/reports]
    ComputeAPI --> Validate[Validate workload + catalog version]
    Validate --> Engine[Pure TypeScript deterministic cost engine]
    Catalog[(Versioned model/pricing/tier catalog)] --> Engine
    Engine --> Snapshot[PII-free report snapshot]
    Snapshot --> DB[(Supabase Postgres: reports)]
    DB --> Result[Public report page /report/:slug]
    Result --> OG[Dynamic Open Graph image]
    Result --> Lead[Email capture after result is visible]
    Lead --> LeadAPI[POST /api/leads]
    LeadAPI --> LeadGuard[Lead rate limit + validation]
    LeadGuard --> LeadsDB[(Supabase Postgres: leads)]
    LeadGuard --> Resend[Resend transactional email]
    Resend --> Visitor
```

## 5. Main user journey and data flow

### 5.1 Landing and workload draft

- The landing page explains the problem and has two intake paths: **Describe my workload** and **Enter workloads manually**.
- A workload is one line in a repeatable list. Required fields: provider, model, monthly requests, average input tokens, average output tokens, task type, quality requirement, repeated-prefix share, and batch-eligible request share.
- Task types are `chat`, `classification_extraction`, `summarisation`, `code_generation`, `rag_qa`, and `agentic_multi_step`.
- Quality requirements are `must_stay_frontier`, `good_enough`, and `cheapest_that_works`.
- Validate ranges and required values in the browser for usability and again on the server for trust.
- Persist the draft in `localStorage` so a refresh does not destroy a visitor's work. Do not persist email or lead details in this draft. Provide a clear reset action.
- Limit the MVP to a documented maximum number of workload lines (proposed: 10) so an anonymous request cannot create unbounded work.

### 5.2 Plain-English intake (the only LLM feature)

1. The browser sends the description to `POST /api/intake/parse`; it never calls Groq directly.
2. The route rejects empty or oversized text (proposed maximum: 4,000 characters), applies per-IP rate limits, and reserves a small estimated amount against the daily LLM budget.
3. The server calls Groq with a strict JSON schema. The prompt asks for workload facts only. It must not ask the model to calculate prices, choose a cheaper model, or make savings claims.
4. Every field includes provenance: `explicit`, `inferred`, or `missing`. Values not supported by the description are `null`/missing, not fabricated defaults. For example, "40k chats/month" may establish request volume and likely task type, but it does not establish average input/output tokens.
5. Parse the returned JSON and validate it with Zod, then run semantic checks (known provider/model IDs, positive bounded counts, valid enums, and consistent provenance). Even strict JSON-schema output still needs application-level validation.
6. Return a draft to the browser. Highlight inferred values and missing required values, and let the user edit all fields before calculation.
7. If the provider errors, times out, exceeds the budget, returns invalid content, or is disabled, return a safe fallback response and show the manual form with a clear explanation. Do not block the rest of the product.
8. Do not store the raw plain-English description by default. Store only the reviewed, structured workload values required to reproduce the report.

### 5.3 Deterministic calculation

The user submits the reviewed workload to `POST /api/reports`. The server validates it, selects an immutable catalog version, runs the pure cost engine, creates a PII-free snapshot, stores it, and returns a public report URL. The browser must not be trusted to submit calculated totals.

The cost engine has no network calls, database calls, or LLM dependency. It accepts a validated workload, a model/pricing catalog version, and explicit scenario assumptions; it returns line-level and total results plus a calculation ledger explaining each step.

### 5.4 Result, share, and lead capture

- The report is available immediately at `/report/[slug]`, before an email is requested.
- The public snapshot includes models, request/token volumes, quality labels, cost figures, lever contributions, catalog version, and assumptions. It excludes email, company name, role, and lead spend band.
- The page includes current monthly spend, optimized monthly spend, annual savings, per-line recommendations, the top three eligible model options per line, and a chart for downgrade, caching, batch, and routing contributions.
- The hypothetical Meterline 20% committed-capacity reduction is shown separately as an additional scenario, not presented as a provider price or guaranteed commercial offer.
- If estimated savings exceed $1,000/month, prominently explain the Meterline committed-capacity option and offer a call CTA. If savings are below $50/month or the workload is already efficient, say so honestly and offer a price-drop alert signup instead of manufacturing a saving.
- Email, optional company name, role, and monthly spend band are collected only after results are visible. A successful lead submission is stored server-side and triggers a Resend email containing the report link.
- Email delivery failure is reported separately; it does not delete the report or hide the public URL.

## 6. Cost engine: calculation order and anti-double-counting rules

All prices are USD per 1 million tokens unless the official provider source states otherwise. The source data model must preserve the provider's actual pricing semantics instead of forcing every provider into one generic discount percentage.

### 6.1 Baseline

For each workload line:

```text
monthly input tokens  = requestsPerMonth * averageInputTokens
monthly output tokens = requestsPerMonth * averageOutputTokens
baseline cost         = input tokens / 1,000,000 * current input price
                      + output tokens / 1,000,000 * current output price
```

Use list pricing for the current model and record the exact catalog version used. Do not include discounts in the baseline.

### 6.2 Optimization sequence

The engine applies levers in this order and records each stage's before/after cost. Each lever's reported contribution is the delta from the immediately preceding stage, not an independent calculation against the original baseline.

1. **Model downgrade:** find the lowest-cost eligible model that meets the user's task-specific quality requirement. Eligibility is determined by the evidence-backed task/model matrix in `MODEL_TIERS.md`, not by model size or marketing labels alone. If no alternative is defensible, retain the current model and explain why.
2. **Routing:** after selecting the primary model, estimate a separately identified easy-request cohort routed to a smaller model that is also eligible for the task and quality requirement. Proposed initial scenario: 20% of requests, visibly labelled as an assumption and editable in the UI. This is not a measured fact. Disable this scenario when the quality requirement is `must_stay_frontier` unless the selected small model is explicitly classified as frontier for that task.
3. **Prompt caching:** apply provider/model-specific cache rules to the repeated-prefix portion of input tokens for each resulting model cohort. Respect minimum cacheable prefix sizes, cache write/read prices, TTL, and whether caching is automatic or requires cache controls. Proposed initial modelling assumption: 90% of the repeated-prefix token volume is billed as cache reads and 10% as writes/refreshes; display this assumption prominently and allow the visitor to change it. Models without a documented caching mechanism receive no caching savings.
4. **Batch processing:** apply provider/model-specific batch rates only to the share of requests the visitor says can wait up to 24 hours. Use published batch prices or documented discounts, not a universal assumed percentage. If the provider does not offer a relevant batch feature, batch savings are zero.
5. **Meterline committed capacity:** after all provider-side optimizations, show an additional hypothetical flat 20% discount on the remaining eligible spend, exactly as required by the brief. Keep it separate from the self-serve optimized total and label it as an assumption, not an existing provider price.

### 6.3 Interactions and no double counting

- Routing creates model cohorts first; caching and batch are then calculated against the models actually assigned to those cohorts.
- Batch-eligible and real-time traffic are separate request cohorts. If official documentation confirms that a provider's cache and batch prices can stack, apply both according to that documentation. If stacking is not supported or is undocumented, do not stack them: calculate batch pricing on the batch cohort and caching on the non-batch cohort.
- Never calculate caching savings on the original model after the engine has recommended replacing that model. The cache calculation uses the final model allocation from downgrade/routing.
- Never subtract a batch percentage from a price that is already a batch-specific rate. Use either the documented batch rate or the documented discount, once.
- Do not apply the 20% Meterline discount to the baseline and then again to the optimized result. Apply it once to the post-lever spend and show its incremental contribution.
- For every line, assert that `baseline - finalCost` equals the sum of the recorded sequential lever contributions (within a small floating-point tolerance). This invariant is a required automated test.
- If a provider's feature compatibility or price cannot be verified, disable that lever for the provider/model and explain why instead of estimating a discount.

### 6.4 Quality and model comparison

- Maintain a task-specific matrix. A model may be frontier for classification but only economy for agentic/multi-step work; there is no universal model ranking.
- `must_stay_frontier` restricts candidates to the frontier tier for that task.
- `good_enough` and `cheapest_that_works` use only candidates explicitly marked eligible for the task in the evidence-backed matrix. The matrix defines the minimum acceptable tier for each task and records where judgement was required.
- Show up to three eligible options, sorted by estimated monthly cost, with current price, quality tier, benchmark/documentation evidence, and the practical trade-off. Do not claim that a model is equivalent solely because it is cheaper.

## 7. Core data contracts

### Workload line

```ts
type TaskType =
  | 'chat'
  | 'classification_extraction'
  | 'summarisation'
  | 'code_generation'
  | 'rag_qa'
  | 'agentic_multi_step';

type QualityRequirement =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest_that_works';

type FieldOrigin = 'explicit' | 'inferred' | 'missing';

interface WorkloadLine {
  id: string;
  providerId: string;
  modelId: string;
  requestsPerMonth: number;
  averageInputTokens: number;
  averageOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number; // 0..1
  batchEligibleShare: number;  // 0..1
}
```

The AI extraction response should wrap each field with its provenance and allow `null` for missing values. The reviewed form converts that draft into a complete `WorkloadLine` before it can be calculated.

### Model/pricing catalog

Each model record should include:

- Stable internal ID, provider ID, display name, exact API/model ID, release/status note, and context limit where verified.
- Input and output USD prices per 1M tokens, with effective/checked date and official pricing URL.
- Cache support type, minimum cacheable prefix, cache read/write prices, cache TTL/options, and source URL where applicable.
- Batch support, batch input/output prices or documented discount, max delay, and source URL where applicable.
- Compatibility metadata describing whether cache and batch pricing stack.
- Quality placement per task, source URL, benchmark/leaderboard name and date, plus a short judgement note.

Do not mix list prices, cached prices, cache writes, batch prices, and third-party reseller prices in a single unlabelled number.

### Report snapshot

Persist the calculation result with:

- Random, unguessable public slug; created timestamp; catalog version; calculation-engine version.
- Public workload lines and normalized model identifiers.
- Baseline, post-self-serve optimization, and post-Meterline scenario totals.
- Per-line model choices, top-three alternatives, lever deltas, explanations, and assumptions.
- No email or lead/company information.

## 8. Database design and access control

### `reports`

- `id` UUID primary key.
- `public_slug` unique, generated from cryptographically secure randomness (at least 128 bits of entropy).
- `public_snapshot` JSONB containing only public report fields.
- `baseline_monthly_usd`, `optimized_monthly_usd`, and `meterline_monthly_usd` numeric columns for filtering/analytics.
- `catalog_version`, `engine_version`, and `created_at`.

### `leads`

- `id` UUID primary key and `report_id` foreign key.
- `email` plus optional `company_name`, `role`, and `monthly_spend_band`.
- `created_at` and consent/source metadata where needed.
- Never expose this table to public/anonymous reads. Do not join lead data into the public report query.

### `security_counters`

- Store hashed identifiers, endpoint key, time window/date, request count, and reserved/actual LLM spend.
- Use an HMAC of the client IP with a server-only secret; do not persist raw IP addresses.
- Use an atomic Postgres RPC/transaction to reserve daily LLM budget before calling Groq, avoiding race conditions when concurrent requests arrive.

### Access rules

- All Supabase service-role access stays in server-only modules. Never include the service-role key in a client component or browser environment variable.
- Deny public access to `leads` and `security_counters` through Row Level Security. Public report reads go through a server route/server component that selects only the public snapshot.
- Validate all incoming values on the server. Treat the public slug as an access token, not as authorization to view lead data.
- Do not save raw prompts, raw IPs, API keys, or provider credentials in report snapshots or logs.

## 9. Abuse protection, LLM cost and latency bounds

Proposed initial limits (make them environment-configurable and document final values in the README):

| Protection | Initial limit / behaviour |
|---|---|
| Plain-English input | 4,000 characters maximum |
| Groq request timeout | 12 seconds; abort on timeout |
| Model output | Strict JSON schema and a 4,000-token output ceiling (raised from 1,200 after the reasoning model intermittently exhausted the smaller cap and the provider returned HTTP 400) |
| Parse rate limit | 5 requests per IP per 15 minutes, plus a daily per-IP ceiling |
| Lead form | 3 submissions per IP per hour; validate email; prevent repeated submissions for the same report/email |
| Daily LLM budget | Hard application-side reservation cap of **$5 USD/day**; reject new LLM calls when exhausted and keep manual entry available |
| Retry policy | Exactly one automatic retry only when the provider rejects the generation with HTTP 400 (provider-side JSON validation failure); all other failures fall back to manual entry with no retry |

The daily budget must be reserved atomically before the provider call and reconciled against returned token usage afterward. Failed or timed-out calls should release unused reservation safely. Configure a provider-side spend/usage limit as an additional safeguard when the provider account supports it; the application-side $5 cap is still mandatory. A budget-exhausted response should return a clear message and the manual form, not a server error.

The route should make one bounded call and never loop over the user's text. Do not add browsing, tools, or agentic execution to the intake model. Keep API keys in deployment secrets and `.env.local` only.

## 10. API route contracts

| Route | Method | Purpose |
|---|---|---|
| `/api/intake/parse` | POST | Validate text, rate-limit, reserve LLM budget, call Groq, validate extraction, return editable draft or manual fallback. |
| `/api/reports` | POST | Validate reviewed workload, run deterministic engine, persist PII-free snapshot, return public URL and totals. |
| `/api/reports/[slug]` | GET | Return only a public report snapshot for the supplied slug. |
| `/api/leads` | POST | Validate post-result lead form, rate-limit, persist lead, send transactional email with report URL. |

Return predictable error objects with stable codes (for example `VALIDATION_ERROR`, `RATE_LIMITED`, `LLM_UNAVAILABLE`, `LLM_BUDGET_EXHAUSTED`, `REPORT_NOT_FOUND`, and `EMAIL_DELIVERY_FAILED`). Do not return stack traces or secrets.

## 11. Frontend routes and component boundaries

- `/` — landing page, product explanation, plain-English intake, multi-line manual workload builder, and saved local draft.
- `/report/[slug]` — server-rendered public report and share controls.
- `/report/[slug]/opengraph-image` — dynamic image showing the report's savings figure. Generate from the public snapshot only; use Next.js metadata and X/Twitter card metadata.

Suggested component groups:

- `components/intake/`: `PlainEnglishIntake`, `WorkloadBuilder`, `WorkloadLineEditor`, `FieldOriginBadge`, `ManualFallbackNotice`.
- `components/report/`: `SavingsSummary`, `LineBreakdown`, `ModelOptionsTable`, `LeverChart`, `AssumptionsDisclosure`, `LeadCaptureForm`, `ShareReport`.
- `components/ui/`: accessible form controls, labels, buttons, alerts, and loading/error states.

Keep server-only database, email, and LLM clients outside files imported by client components. Keep the cost engine pure and independently testable.

## 12. Required test strategy

Minimum requirement: at least eight automated tests, including five cost-engine tests (one must prove no double counting) and two LLM-output validation tests. Target more than the minimum where time allows.

1. Baseline cost correctly uses input and output token prices per million.
2. Downgrade only selects a model eligible for the task and quality requirement.
3. `must_stay_frontier` never selects a non-frontier model.
4. Cache calculation uses provider-specific cache read/write prices and ignores unsupported models or prefixes below the minimum.
5. Batch calculation applies only to the batch-eligible share and uses batch prices once.
6. Cache/batch incompatibility does not stack discounts; sequential lever totals reconcile to the final amount (the explicit no-double-counting test).
7. Routing is disabled for frontier-only requirements unless the routed model is independently frontier-eligible.
8. LLM extraction accepts a valid schema response and preserves explicit/inferred/missing provenance.
9. LLM extraction rejects malformed, unknown-model, out-of-range, or contradictory output and returns the manual fallback path.
10. Public report serialization strips lead PII.
11. Daily-budget reservation rejects a request that would exceed the $5 cap.
12. Public report slug lookup cannot return lead records.

Use deterministic fixtures and do not call a real LLM or paid provider from unit tests. Add integration tests with mocked provider responses for timeout, invalid JSON, budget exhaustion, and email failure.

## 13. CI, deployment, and quality gates

GitHub Actions (`.github/workflows/ci.yml`) runs on pushes to `main` and pull requests:

1. Install dependencies with the lockfile.
2. Run ESLint.
3. Run `tsc --noEmit` (or the project's equivalent type-check script).
4. Run all Vitest tests.

Do not merge/push a broken main branch knowingly. The latest `main` commit must have green checks before submission.

Deployment sequence:

1. Create Supabase schema and server-only credentials.
2. Configure Vercel environment variables for Supabase, Groq, Resend, app URL, HMAC secret, and LLM budget.
3. Deploy the Next.js app and verify database connectivity, report generation, public report access, Open Graph image, lead submission, and email delivery.
4. Verify no secrets appear in client bundles, source maps, logs, or Git history.
5. Run Lighthouse on the deployed mobile URL and target Performance >= 85, Accessibility >= 90, and Best Practices >= 90.
6. Capture at least three genuine screenshots and a short demo video for `README.md`.

The Supabase free tier currently notes that free projects pause after one week of inactivity. Check project status before evaluator review; upgrade or use another supported always-on database option if this threatens availability.

## 14. What changes at 10,000 reports/day

The MVP deliberately uses one Next.js application and Supabase Postgres. At 10,000 reports/day I would:

- Move rate limiting and distributed budget reservations to a dedicated Redis/Upstash service or a hardened shared counter service, while retaining atomic spend accounting.
- Use a managed Postgres connection pooler, proper indexes on `public_slug`, `created_at`, and report totals, and partition/archive older report and counter data.
- Cache immutable public report snapshots and generated OG images at the CDN using versioned cache keys; keep lead data private and uncached.
- Move email delivery and non-critical analytics to a durable background queue with retries and dead-letter handling.
- Separate the intake LLM worker from the web request path if volume/latency requires it, with a queue, concurrency limit, per-day spend ledger, and circuit breaker.
- Add structured observability for route latency, provider errors, token usage, budget reservations, report-generation failures, and email delivery. Never log raw intake text or PII by default.
- Add load tests and database query monitoring before scaling compute. The pure cost engine remains deterministic and can be scaled horizontally without changing its business rules.

## 15. Official references to verify during implementation

The exact URLs and checked dates for every model price must also appear in `PRICING_SOURCES.md`. The links below are starting points, not a substitute for checking each selected model and feature individually on the date of implementation.

- OpenAI API pricing: https://platform.openai.com/pricing/
- Anthropic Claude API pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Google Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
- Mistral API pricing: https://docs.mistral.ai/inference/pricing
- DeepSeek API pricing: https://api-docs.deepseek.com/quick_start/pricing/
- Groq supported models and pricing: https://console.groq.com/docs/models
- Groq structured outputs: https://console.groq.com/docs/structured-outputs
- Groq prompt caching and cache/batch interaction: https://console.groq.com/docs/prompt-caching
- Supabase pricing: https://supabase.com/pricing
- Resend pricing: https://resend.com/pricing

---

**Implementation rule:** Treat this document as the agreed design, but verify each technical assumption against the current provider documentation while building. When code forces a different decision, update this document and record the reason in `BUILD_LOG.md` and `RETRO.md` rather than leaving the architecture inaccurate.
