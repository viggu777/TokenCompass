# PROMPTS.md — TokenCompass intake prompts

TokenCompass uses an LLM in exactly one place: turning a plain-English
workload description into structured draft fields for the user to review.
The full, actual prompts live in `src/lib/intake/groq.ts`
(`INTAKE_SYSTEM_PROMPT` and `EXTRACTION_JSON_SCHEMA`); this file mirrors
them for reviewers. Unit tests mock the provider — no live call is made in
tests, and no real call was used to generate this document's examples.

## System prompt (verbatim)

```text
You extract LLM workload facts from a user's plain-English description for a cost-estimation form. Output ONLY structured data matching the schema. Rules:
- Extract facts only. Never estimate prices, costs, savings, model quality, or rankings, and never recommend a replacement model.
- For every field set origin to "explicit" when the user directly stated the value, "inferred" when it is strongly implied by the description (for example a named task type), and "missing" with a null value when the description does not support a value. Never guess missing numbers: if the user gives no token counts, average input/output tokens must be missing, not invented.
- providerId must be one of: openai, anthropic, google-gemini, mistral, deepseek, groq. Use groq for hosted open-weight models served by Groq such as Llama or GPT-OSS.
- modelId must be the exact provider API model ID only when the user named a specific model; otherwise missing.
- taskType must be one of: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step.
- qualityRequirement must be one of: must_stay_frontier, good_enough, cheapest_that_works.
- repeatedPrefixShare and batchEligibleShare are fractions between 0 and 1; only set them when the description supports them (for example "long shared system prompt" supports inferred repeatedPrefixShare, "nightly job" supports inferred batchEligibleShare).
- Split genuinely different workloads into separate lines only when the description clearly describes them as separate workloads. When in doubt, use one line and add a warning.
- Add warnings for ambiguity, missing required facts, or values the user must confirm.
```

## User message template

```text
Extract workload lines from this description:

<the user's text, max 4,000 characters, validated before the call>
```

## Output schema (summary)

Strict JSON schema (`response_format: json_schema`, `strict: true`) named
`workload_extraction`, returning:

- `schemaVersion` — always `"1.0.0"` for this contract version.
- `lines` — 1 to 10 workload drafts. Every field is a wrapped object
  `{ value, origin }` where `origin` is `explicit | inferred | missing`.
  `missing` always carries `value: null` (enforced again by Zod).
- `warnings` — up to 20 short strings (ambiguity, facts to confirm).

Implemented in code as `EXTRACTION_JSON_SCHEMA` in
`src/lib/intake/groq.ts`; the identical shape is validated with
`extractionResponseSchema` in `src/lib/validation/extraction.ts`.

## Why it is written this way

- **Extraction only.** The prompt forbids prices, savings, rankings, and
  recommendations because the deterministic engine owns all math; an LLM
  inventing a discount would be unauditable.
- **Provenance is structural, not decorative.** Requiring every field to
  declare explicit/inferred/missing makes "the model guessed" visible in
  the UI (`FieldOriginBadge`) and lets the builder refuse calculation
  while required fields are still missing.
- **Missing beats plausible.** The classic failure here is a model happily
  inventing average token counts for "40k chats a month". The prompt
  names that exact case, and the Zod discriminated union rejects any
  `missing` field carrying a non-null value.
- **Structured output + Zod + catalog check, in layers.** Groq's strict
  JSON schema constrains shape; Zod re-validates ranges/enums/provenance
  server-side; a final check rejects provider/model pairs that are not in
  the verified catalog. Any layer failing returns a predictable error and
  the manual form — the tool works fully with AI off.
- **Bounded cost/latency.** One call (plus exactly one retry when the
  provider itself rejects the generation with HTTP 400 — observed
  intermittently when the reasoning model exhausted a smaller output
  cap), 12-second timeout, 4,000 max output tokens, temperature 0, plus
  per-IP rate limiting and a daily spend cap enforced in the route with
  atomic DB reservation.

## Worked examples (expected behaviour)

Input: *"We run a support bot on GPT-4-class models, about 40k chats a
month, long system prompt, and a nightly job that tags 200k tickets."*

Expected extraction behaviour:

- requestsPerMonth: `40000` (explicit, chat line) and `200000` (explicit,
  nightly line, only if split as a clearly separate workload).
- averageInputTokens / averageOutputTokens: **missing** on both lines —
  the description never states them; the user must supply them.
- taskType: `chat` (inferred) for the bot; `classification_extraction`
  (inferred) for ticket tagging.
- repeatedPrefixShare: inferred > 0 for the bot ("long system prompt"),
  exact fraction left for the user to confirm.
- batchEligibleShare: inferred > 0 for the nightly tagging job.
- Warnings flag the missing token counts.

## What didn't work / pitfalls designed against

No live prompt iterations were run against the provider while writing this
file (unit tests mock Groq; nothing here claims otherwise). The iterations
that shaped this design, from the architecture phase:

1. **"Just ask the model for JSON"** — unstructured JSON from an LLM
   drifts in shape and quietly drops nulls. Replaced with strict
   JSON-schema output *plus* independent Zod validation.
2. **Estimating missing tokens "reasonably"** — rejected outright: a
   plausible-sounding 800-token average would silently poison every
   downstream saving figure. Missing stays missing and blocks calculation
   until a human fills it.
3. **Trusting model names from prose** — models hallucinate plausible IDs.
   The catalog consistency check falls back to manual entry when a
   provider/model pair is not in the verified catalog.
4. **Letting the LLM choose the cheaper model** — explicitly forbidden in
   the prompt and structurally unnecessary: eligibility and ranking are
   deterministic code over `MODEL_TIERS.md`.
