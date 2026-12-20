## Day 1 — 2026-12-15
**Hours worked:** 0
**Shipped today:** Nothing built. The assignment was received today but not yet seen due to intern work.
**Learned:** No time to review the brief today because of the internship schedule.
**Stuck on:** Intern work; no build time available.
**Tomorrow:** Start the TokenCompass build.

## Day 2 — 2026-12-16
**Hours worked:** 0
**Shipped today:** Nothing built. The assignment was still unseen due to intern work.
**Learned:** Intern work took the full day again; planning had to wait.
**Stuck on:** No evening slot available for project work today.
**Tomorrow:** Start the build in the evening.

## Day 3 — 2026-12-17
**Hours worked:** 1
**Shipped today:** Workspace audit; public GitHub repo created under viggu777/TokenCompass; Next.js 16 + TypeScript + Tailwind scaffold with GitHub Actions CI; domain types and Zod validation contracts with 22 new tests. All pushed with green CI.
**Learned:** Windows Application Control on this machine blocks unsigned native .node binaries, so local builds use webpack + WASM SWC and tests are verified in Linux CI; strict Zod objects keep lead PII out of public reports by construction.
**Stuck on:** Local Vitest execution is blocked by the machine policy (the same suite passes in CI); the active GitHub account had to be switched to viggu777 before creating the remote.
**Tomorrow:** Dec 18 evening/night blocks: verify official provider pricing and build the model catalog, then the deterministic cost engine.

## Day 4 — 2026-12-18
**Hours worked:** 3
**Shipped today:** Verified catalog of 18 models across 6 providers from official pricing pages (PRICING_SOURCES.md, MODEL_TIERS.md); deterministic cost engine with sequential anti-double-counting levers and 12 tests; full suite of 41 tests green in CI.
**Learned:** Provider pricing semantics differ wildly (peak/off-peak at DeepSeek, short/long context at OpenAI, implicit caching at Gemini); a single generic discount would hide all of it, and unverified levers must be disabled rather than estimated.
**Stuck on:** Local test execution is still blocked by this machine's policy (CI verifies the suite); typecheck and CI caught two of my own mistakes before they shipped.
**Tomorrow:** Landing page, manual workload builder, Groq plain-English intake and results page.

## Day 5 — 2026-12-19
**Hours worked:** 5
**Shipped today:** Landing page with live worked example and catalog snapshot; manual multi-line workload builder with localStorage persistence; Groq plain-English intake (server-side, schema-validated, manual fallback) with PROMPTS.md; results dashboard with per-line savings and lever chart; LANDING_COPY.md; dark-theme design polish, interactive How-it-works stepper, and an accessibility pass. All pushed with green CI.
**Learned:** The LLM belongs only at intake — extraction with explicit/inferred/missing provenance — while every number stays deterministic in the engine. Users trust the tool when inferred values are visibly marked and editable before any calculation.
**Stuck on:** Next.js 16 cache-component constraints (new Date() in prerender, scrollIntoView in tests) needed small targeted fixes; local webpack build cannot compile next/og ImageResponse on this Windows machine, so the Linux CI turbopack build is the production proof.
**Tomorrow:** Backend persistence (Supabase reports/leads), shareable report URLs with dynamic OG images, Resend email, rate limiting and the $5/day LLM budget cap; homepage hero/FAQ/footer redesign.

## Day 6 — 2026-12-20
**Hours worked:** 6
**Shipped today:** Supabase schema with RLS, service_role grants, atomic rate-limit and LLM-budget RPCs; reports create/get APIs and public /report/[slug] pages; dynamic OG images per report; lead capture with Resend transactional email; homepage hero fit-to-viewport recomposition, seamless provider marquee, redesigned FAQ accordion and four-column footer. Fixed a production permission bug (missing service_role grants) and two CI smoke-test failures caused by the redesign. Report saving verified end-to-end locally and on the live Vercel deployment.
**Learned:** Generated-then-ungranted Postgres tables fail at runtime with 42501 even for service_role — grants belong in the migration itself. Smoke tests must match accessible names that legitimately appear twice (hero + footer CTA), not a single assumed match.
**Stuck on:** Local Windows Application Control still blocks native test/build binaries, so tests and the production build are verified in Linux CI; Vercel needed its environment variables set before report saving worked live.
**Tomorrow:** Finish the remaining submission documents (README, RETRO, TESTS, GTM, UNIT_ECONOMICS, METRICS, CUSTOMER_CONVERSATIONS), capture screenshots and record the demo video, run Lighthouse on the deployed URL, commit, and submit the Google Form before 23:59 IST.
