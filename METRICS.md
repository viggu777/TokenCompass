# Metrics

## North Star metric

**Qualified savings reports per week** — the number of saved reports in a week whose identified potential savings are at least $500/month and which include a valid email.

Why this metric: TokenCompass is a lead-generation asset, not a daily-use product. Most teams run it a few times a year — at bill shock, at a cheaper model launch, or when re-pricing their own product. Daily active users would punish that healthy behaviour. A qualified savings report is the moment value is created *and* captured: the user has seen a specific, sourced saving worth acting on, and Meterline has a consented, quantified lead. It sits downstream of traffic and trust, upstream of revenue. If it grows, the business works; if vanity traffic grows but it does not, it does not.

## Three input metrics that drive it

1. **Completed calculations per week.** The top of the value funnel. Driven by qualified traffic and by intake friction: AI extraction success rate, missing-field completion rate, and time-to-first-result. If calculations stall, fix intake before buying traffic.
2. **Calculation → saved report rate.** Trust and shareability, driven by results-page clarity and by the email ask arriving only after value is shown. Low rate + high calculations means the output is not believed or not screenshot-worthy.
3. **Qualified rate (saved reports ≥ $500/month savings).** Targeting quality: whether distribution reaches teams with real, inefficient spend — exactly who Meterline sells to.

Qualified savings reports = calculations × save rate × qualification rate. Weekly, not daily, because the underlying behaviour is episodic: a single launch day can legitimately triple a week's number.

## What I'd instrument first

Privacy-respecting, server-side where possible, no workload content stored in analytics:

- `calculation_completed` — line count, task types, spend and savings bands (never exact figures tied to identity), AI vs manual entry
- `ai_extract_succeeded` / `ai_extract_failed` (reason class) and edited-fields count — intake quality
- `report_saved` — email present (boolean only), optional lead fields present (booleans)
- `report_opened` — public views per slug, server-side — the share loop
- `lead_submitted`, `call_booked` (with first-touch source) — revenue-side joins

First dashboard: the three input metrics, extraction success rate, median savings. No per-user tracking or raw prompts in analytics.

## What number would make me change direction

Two kill/pivot signals, judged after at least 1,000 completed calculations so the rates are real:

- **Calculation → qualified report below 2%** (i.e. the product delights but never captures): the results or the ask are wrong. Pivot the surface, not the audience — lead with the Meterline call inside the results for high-savings reports and retest before spending on distribution.
- **Median identified savings below $50/month** across saved reports: we are attracting workloads that are already efficient or too small to monetise. Pivot targeting and distribution toward larger, launch-era workloads (support/chat products at the $500+/month band) and toward the Meterline-onboarding audit channel, rather than broad free-traffic pushes.

Conversely, if qualified reports grow but report→call stays under 2%, the problem is sales handoff, not the tool.
