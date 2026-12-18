# PRICING_SOURCES.md — TokenCompass

Every price used by the cost engine, with the official source and the date it
was checked. **Catalog version:** `2026-12-18.1` · **Last verified:** 2026-12-18.
All prices are USD per 1M tokens unless stated otherwise. If a price could not
be verified on an official page, the lever is disabled in the catalog (marked
"not calculated") rather than estimated.

## OpenAI — https://developers.openai.com/api/docs/pricing — checked 2026-12-18

Standard rates, short context (≤272k input tokens). Long-context rates are
higher and are **not** modelled (see notes in `src/lib/catalog/models.ts`).

- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (GPT-6.3 Astra): cached input $0.40 / 30m write $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Batch (GPT-6.3 Astra): input $4.00 / output $20.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (GPT-6.1 Terra): cached input $0.05 / 30m write $1.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Batch (GPT-6.1 Terra): input $0.50 / output $2.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (GPT-6 Luna): cached input $0.01 / 30m write $0.125 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Batch (GPT-6 Luna): input $0.05 / output $0.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18

## Anthropic — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18

- Claude Fable 5.2 (`claude-fable-5-2`): input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (Claude Fable 5.2): 5m write $10 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Batch (Claude Fable 5.2): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (Claude Sonnet 5.5): 5m write $2.50 / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Batch (Claude Sonnet 5.5): input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (Claude Haiku 5.5): 5m write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Batch (Claude Haiku 5.5): input $0.05 / output $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18

Notes: 1-hour cache writes cost more (Fable $16 / Sonnet $4 / Haiku $0.20); the
engine models 5-minute writes. Anthropic's FAQ confirms Batch API and prompt
caching discounts combine. Haiku 5.5 prices above are the ≤100k-token prompt
tier; prompts over 100k pay $0.50/$2.50 (batch $0.25/$1.25), not modelled.

## Google Gemini — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18

Standard paid-tier rates. Gemini 4 models use implicit caching (no separate
write fee published); the engine models cache writes at the standard input
price. Explicit-cache storage fees (per 1M tokens/hour) are excluded.

- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (Gemini 4 Carbon): $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Batch (Gemini 4 Carbon): input $2.00 / output $10.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Gemini Helium (`gemini-helium`): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (Gemini Helium): $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Batch (Gemini Helium): input $0.75 / output $3.75 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (Gemini 3.5 Flash-Lite): $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Batch (Gemini 3.5 Flash-Lite): input $0.15 / output $1.25 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18

Notes: Gemini announced cache-pricing changes from Jan 12, 2027 (cache writes
at 1.25× base input from that date); before that, implicit-caching reads are
modelled with writes at standard input price. Audio input rates differ and
are not modelled separately.

## Mistral — https://docs.mistral.ai/inference/pricing — checked 2026-12-18

- Mistral Large 4 (`mistral-large-4-0`): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Cached input (Mistral Large 4): $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Mistral Small 4 (`mistral-small-4-0-26-03`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Ministral 3 (3B) (`ministral-3-3b-25-12`): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18

Notes: No separate cache-write fee is published for Mistral Large 4, so writes
are modelled at the standard input price. Small 4 and Ministral 3 (3B) publish
no cached-input price, so caching savings are **not calculated** for them.
Batching is a listed feature, but no batch token prices were published on the
checked page (the pricing table's Batch view carries no values in the fetched
source), so batch savings are **not calculated** for Mistral models yet.

## DeepSeek — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18

PEAK-window list rates are the catalog basis (off-peak is half of peak).

- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 per 1M tokens (peak); cache hit $0.044 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.30 / output $1.20 per 1M tokens (peak); cache hit $0.006 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- DeepSeek V4 Flash Vision legacy name (`deepseek-v4-flash-vision-exp`): billed at Flash pricing (served by V4.1-Flash-1214) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18

Notes: Cache misses (including first writes) bill at the input price; only
cache-hit prices differ. No batch pricing is published on the checked page, so
batch savings are **not calculated** for DeepSeek. Peak hours are Mon–Fri
01:00–04:00 and 06:00–10:00 UTC excluding Chinese public holidays; all other
times are off-peak at half these rates.

## Groq (hosted open-weight) — https://console.groq.com/docs/models — checked 2026-12-18

- GPT-OSS 120B (`openai/gpt-oss-120b`): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- Qwen3.8 27B (`qwen/qwen3.8-27b`, preview): input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- GPT-OSS 20B (`openai/gpt-oss-20b`): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18

Notes: Llama 3.1 8B / 3.3 70B on Groq are enterprise "Contact Sales" priced on
the checked page, so no self-serve price exists to model — they are excluded
rather than guessed. Groq documents prompt caching and batch/flex processing,
but publishes no cache or batch token prices on the checked page, so caching
and batch savings are **not calculated** for Groq models. Qwen3.8 27B is a
Groq *preview* model (evaluation only, may change with short notice).

## Modelling assumptions that apply across providers

- Cache writes use the 5-minute (Anthropic) / 30-minute (OpenAI) write rates
  where published; otherwise writes are modelled at the standard input price.
- Where a provider publishes batch-table cached rates (OpenAI, Anthropic,
  Gemini), cache and batch are modelled as stacking; elsewhere they are not
  stacked (batch cohort gets batch pricing, non-batch cohort gets caching).
- Minimum cacheable prefix lengths were not verified in the checked sources
  for any provider, so the engine does not gate caching on a minimum prefix
  in this catalog version. This is a known limitation, recorded here rather
  than filled with guessed minimums.
