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
