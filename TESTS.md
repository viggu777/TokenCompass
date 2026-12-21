# Tests

TokenCompass ships **64 automated tests** across 12 test files (Vitest + Testing Library, jsdom environment). The suite runs in GitHub Actions on every push to `main` (`.github/workflows/ci.yml`): lint → typecheck → test → production build. The latest commit on `main` is green.

## How to run

```bash
npm test          # vitest run — full suite (64 tests)
npm run lint      # eslint .
npm run typecheck # tsc --noEmit
npm run build     # next build (turbopack)
```

> Note: on the original Windows development machine, Application Control blocks unsigned native binaries, so Vitest could not execute locally there; the identical suite is executed by Linux CI on every push and was verified green that way. On any normal machine (and in CI) `npm test` runs the full suite directly.

## Coverage by file

### Cost engine — `src/lib/engine/costEngine.test.ts` (12 tests)

1. calculates baseline from per-1M list prices and downgrades only to eligible models
2. selects the economy model only under `cheapest_that_works`
3. never selects a non-frontier model under `must_stay_frontier`, and disables routing
4. routes the assumed easy share to a cheaper distinct model
5. prices caching with provider read/write rates on the repeated prefix
6. applies no caching below the documented minimum prefix
7. applies batch prices once, only to the batch-eligible share
8. **sequential lever contributions reconcile exactly to baseline − Meterline total** (proves levers are not double-counted)
9. reports zero self-serve savings for an already-cheapest workload
10. throws on an unknown current model
11. throws on out-of-range engine options
12. runs against the shipped catalog with sorted top-3 alternatives and reconciling totals

### LLM output validation — `src/lib/intake/groq.test.ts` (9 tests) + `src/lib/validation/extraction.test.ts` (7 tests)

Groq service (`groq.test.ts`):

1. accepts valid structured output and preserves provenance + missing tokens
2. fails closed (manual fallback) when no API key is configured
3. rejects malformed JSON content
4. rejects schema-invalid output (unknown provider)
5. rejects provider/model pairs outside the verified catalog
6. normalizes inferred-with-null to missing and missing-with-value to inferred
7. retries exactly once when the provider rejects generation with HTTP 400
8. fails closed when the provider keeps returning HTTP 400 after the retry
9. maps provider network failures and timeouts to a safe fallback error

Extraction schema (`extraction.test.ts`):

1. accepts a valid draft and preserves provenance, incl. missing tokens
2. rejects missing provenance carrying a non-null (fabricated) value
3. rejects explicit/inferred provenance carrying null
4. rejects unknown provider values in extracted fields
5. rejects a mismatched schema version
6. accepts and trims valid text
7. rejects empty and oversized text

### Catalog — `src/lib/catalog/catalog.test.ts` (6 tests)

1. has exactly 18 priced models: 3 per provider across 6 providers
2. every model has a source URL, checked date, and non-negative prices
3. model IDs are unique per provider and internal IDs are unique
4. finds models by provider + exact API model ID
5. unsupported cache/batch levers carry no prices
6. tier matrix covers every model for every task type

### Workload validation — `src/lib/validation/workload.test.ts` (7 tests)

1. accepts a valid workload line
2. rejects negative and fractional monthly requests
3. rejects NaN and Infinity token values
4. rejects impossible shares outside [0, 1]
5. rejects unknown provider, task type, and quality requirement
6. rejects unknown extra keys (strict object)
7. accepts 1 to 10 lines and rejects 0 and 11

### Report & lead shapes (PII safety) — `src/lib/validation/report.test.ts` (6 tests)

1. accepts a valid public summary
2. rejects lead PII keys anywhere in the public shape
3. rejects short slugs and negative money
4. accepts a minimal lead and normalizes email casing
5. accepts optional company, role, and spend band
6. rejects invalid email, unknown spend band, and empty company name

### Report summary & slugs — `src/lib/report/buildSummary.test.ts` (2 tests)

1. builds a schema-valid, PII-free summary from an engine result
2. generates 128-bit slugs that pass the public slug schema

### API envelopes — `src/lib/validation/api.test.ts` (2 tests)

1. accepts a success envelope carrying validated data
2. accepts a known error code and rejects unknown codes

### Security hashing — `src/lib/security/hash.test.ts` (4 tests)

1. is deterministic for the same IP and secret, and hides the raw IP
2. changes when the secret changes
3. differs for different IPs under the same secret
4. fails closed when HMAC_SECRET is missing

### UI components

`src/components/intake/WorkloadBuilder.test.tsx` (5 tests):

1. adds and removes workload lines
2. shows validation errors inline in the field instead of calculating invalid input
3. restores a saved draft from localStorage after reload
4. AI draft with missing fields: friendly inline errors, editing or "Use this value" clears them, then calculates
5. calculates and shows results for a valid manual workload

`src/components/how/HowItWorks.test.tsx` (3 tests):

1. starts on step 1 and advances with Next
2. jumps directly to a step via its tab
3. wraps back to step 1 from the last step

`src/app/page.test.tsx` (1 test):

1. renders the TokenCompass landing hero and workload builder

## Requirement check

- Minimum 8 tests: **64 total** ✓
- At least 5 on the cost engine: **12**, including test 8 above proving levers are not double-counted ✓
- At least 2 on validating LLM output: **16** (9 service + 7 schema) ✓
