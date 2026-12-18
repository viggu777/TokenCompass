import type { ProviderId } from "../domain/constants";

/**
 * Versioned model/pricing catalog (Prompt 3).
 *
 * Every price below was checked on the provider's official pricing page on
 * CATALOG_LAST_VERIFIED_AT. See PRICING_SOURCES.md for the exact URL and
 * basis per model. Rules enforced here and in tests:
 * - No guessed prices: a lever/feature whose price could not be verified on
 *   an official page is marked unsupported with a note, and the engine
 *   calculates zero savings for it.
 * - Cache `writePer1MUsd` is a published write price where one exists;
 *   otherwise it is modelled at the standard input price (no separate write
 *   fee is published — first-time tokens are billed as normal input), which
 *   is documented per model in PRICING_SOURCES.md.
 * - Minimum cacheable prefix tokens are only set where documented; `null`
 *   means "not verified in the checked source" (engine does not gate on it).
 */

export const CATALOG_VERSION = "2026-12-18.1" as const;
export const CATALOG_LAST_VERIFIED_AT = "2026-12-18" as const;

export type CatalogTierLabel = "flagship" | "mid" | "economy";

export interface CachePricing {
  supported: boolean;
  readPer1MUsd: number | null;
  writePer1MUsd: number | null;
  minPrefixTokens: number | null;
  sourceUrl: string | null;
  note: string;
}

export interface BatchPricing {
  supported: boolean;
  inputPer1MUsd: number | null;
  outputPer1MUsd: number | null;
  maxDelayHours: number | null;
  /** True only where official docs show cache+batch can combine. */
  stacksWithCache: boolean | null;
  sourceUrl: string | null;
  note: string;
}

export interface CatalogModel {
  /** Stable internal ID used in tier matrix and reports. */
  id: string;
  providerId: ProviderId;
  displayName: string;
  /** Exact API model ID a user sends to the provider. */
  apiModelId: string;
  tierLabel: CatalogTierLabel;
  contextWindowTokens: number | null;
  inputPer1MUsd: number;
  outputPer1MUsd: number;
  cache: CachePricing;
  batch: BatchPricing;
  pricingSourceUrl: string;
  pricingCheckedAt: string;
  /** Basis/limitations for this entry (context tiers, preview status, ...). */
  note: string;
}

const unsupportedCache = (note: string): CachePricing => ({
  supported: false,
  readPer1MUsd: null,
  writePer1MUsd: null,
  minPrefixTokens: null,
  sourceUrl: null,
  note,
});

const unsupportedBatch = (note: string): BatchPricing => ({
  supported: false,
  inputPer1MUsd: null,
  outputPer1MUsd: null,
  maxDelayHours: null,
  stacksWithCache: null,
  sourceUrl: null,
  note,
});

const OPENAI_SOURCE = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_SOURCE =
  "https://platform.claude.com/docs/en/about-claude/pricing";
const GEMINI_SOURCE = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_SOURCE = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK_SOURCE = "https://api-docs.deepseek.com/quick_start/pricing/";
const GROQ_SOURCE = "https://console.groq.com/docs/models";

export const CATALOG_MODELS: readonly CatalogModel[] = [
  // ---- OpenAI (Standard, short-context <=272k token rates) ----
  {
    id: "openai-gpt-6-3-astra",
    providerId: "openai",
    displayName: "GPT-6.3 Astra",
    apiModelId: "gpt-6.3-astra",
    tierLabel: "flagship",
    contextWindowTokens: null,
    inputPer1MUsd: 8.0,
    outputPer1MUsd: 40.0,
    cache: {
      supported: true,
      readPer1MUsd: 0.4,
      writePer1MUsd: 10.0,
      minPrefixTokens: null,
      sourceUrl: OPENAI_SOURCE,
      note: "30m cache-write rate used; 12h write rate is $20.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 4.0,
      outputPer1MUsd: 20.0,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: OPENAI_SOURCE,
      note: "Batch table publishes cached-input rates, so cache+batch stack.",
    },
    pricingSourceUrl: OPENAI_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Short-context (<=272k input tokens) Standard rates. Long-context rates are higher (input $16 / output $60) and are not modelled; requests over 272k tokens will be under-estimated.",
  },
  {
    id: "openai-gpt-6-1-terra",
    providerId: "openai",
    displayName: "GPT-6.1 Terra",
    apiModelId: "gpt-6.1-terra",
    tierLabel: "mid",
    contextWindowTokens: null,
    inputPer1MUsd: 1.0,
    outputPer1MUsd: 5.0,
    cache: {
      supported: true,
      readPer1MUsd: 0.05,
      writePer1MUsd: 1.25,
      minPrefixTokens: null,
      sourceUrl: OPENAI_SOURCE,
      note: "30m cache-write rate used; 12h write rate is $2.50.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 0.5,
      outputPer1MUsd: 2.5,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: OPENAI_SOURCE,
      note: "Batch table publishes cached-input rates, so cache+batch stack.",
    },
    pricingSourceUrl: OPENAI_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Short-context Standard rates; long-context rates apply above 272k input tokens.",
  },
  {
    id: "openai-gpt-6-luna",
    providerId: "openai",
    displayName: "GPT-6 Luna",
    apiModelId: "gpt-6-luna",
    tierLabel: "economy",
    contextWindowTokens: null,
    inputPer1MUsd: 0.1,
    outputPer1MUsd: 0.5,
    cache: {
      supported: true,
      readPer1MUsd: 0.01,
      writePer1MUsd: 0.125,
      minPrefixTokens: null,
      sourceUrl: OPENAI_SOURCE,
      note: "30m cache-write rate used; 12h write rate is $0.25.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 0.05,
      outputPer1MUsd: 0.25,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: OPENAI_SOURCE,
      note: "Batch table publishes cached-input rates, so cache+batch stack.",
    },
    pricingSourceUrl: OPENAI_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Short-context Standard rates; long-context rates apply above 272k input tokens.",
  },
  // ---- Anthropic ----
  {
    id: "anthropic-claude-fable-5-2",
    providerId: "anthropic",
    displayName: "Claude Fable 5.2",
    apiModelId: "claude-fable-5-2",
    tierLabel: "flagship",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 8.0,
    outputPer1MUsd: 40.0,
    cache: {
      supported: true,
      readPer1MUsd: 0.2,
      writePer1MUsd: 10.0,
      minPrefixTokens: null,
      sourceUrl: ANTHROPIC_SOURCE,
      note: "5-minute cache-write rate used; 1-hour write rate is $16. Cache reads are 0.025x base input.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 4.0,
      outputPer1MUsd: 20.0,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: ANTHROPIC_SOURCE,
      note: "50% Batch API discount; Anthropic FAQ confirms batch and caching discounts combine.",
    },
    pricingSourceUrl: ANTHROPIC_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Positioned by Anthropic for demanding reasoning and long-horizon agentic work.",
  },
  {
    id: "anthropic-claude-sonnet-5-5",
    providerId: "anthropic",
    displayName: "Claude Sonnet 5.5",
    apiModelId: "claude-sonnet-5-5",
    tierLabel: "mid",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 2.0,
    outputPer1MUsd: 10.0,
    cache: {
      supported: true,
      readPer1MUsd: 0.1,
      writePer1MUsd: 2.5,
      minPrefixTokens: null,
      sourceUrl: ANTHROPIC_SOURCE,
      note: "5-minute cache-write rate used; 1-hour write rate is $4. Cache reads are 0.05x base input.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 1.0,
      outputPer1MUsd: 5.0,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: ANTHROPIC_SOURCE,
      note: "50% Batch API discount; cache and batch discounts combine per Anthropic FAQ.",
    },
    pricingSourceUrl: ANTHROPIC_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Anthropic positions Sonnet 5.5 as speed + intelligence for high-volume and coding workloads.",
  },
  {
    id: "anthropic-claude-haiku-5-5",
    providerId: "anthropic",
    displayName: "Claude Haiku 5.5",
    apiModelId: "claude-haiku-5-5",
    tierLabel: "economy",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 0.1,
    outputPer1MUsd: 0.5,
    cache: {
      supported: true,
      readPer1MUsd: 0.01,
      writePer1MUsd: 0.125,
      minPrefixTokens: null,
      sourceUrl: ANTHROPIC_SOURCE,
      note: "5-minute cache-write rate used; 1-hour write rate is $0.20.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 0.05,
      outputPer1MUsd: 0.25,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: ANTHROPIC_SOURCE,
      note: "50% Batch API discount at the <=100k prompt tier; cache and batch combine.",
    },
    pricingSourceUrl: ANTHROPIC_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Prices are the tier for prompts up to 100,000 tokens. Prompts over 100k pay $0.50/$2.50 (batch $0.25/$1.25), which is not modelled.",
  },
  // ---- Google Gemini ----
  {
    id: "google-gemini-4-carbon",
    providerId: "google-gemini",
    displayName: "Gemini 4 Carbon",
    apiModelId: "gemini-4-carbon",
    tierLabel: "flagship",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 4.0,
    outputPer1MUsd: 20.0,
    cache: {
      supported: true,
      readPer1MUsd: 0.2,
      writePer1MUsd: 4.0,
      minPrefixTokens: null,
      sourceUrl: GEMINI_SOURCE,
      note: "Implicit caching only; no separate write fee published, so modelled writes are billed at the standard input price. A cache price change is announced from Jan 12, 2027.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 2.0,
      outputPer1MUsd: 10.0,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: GEMINI_SOURCE,
      note: "Batch table publishes a batch context-caching price ($0.10), so cache+batch stack.",
    },
    pricingSourceUrl: GEMINI_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Google's most capable reasoning model on the checked page. Standard (paid) tier rates; Priority/Flex/Contributor tiers differ.",
  },
  {
    id: "google-gemini-helium",
    providerId: "google-gemini",
    displayName: "Gemini Helium",
    apiModelId: "gemini-helium",
    tierLabel: "mid",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 1.5,
    outputPer1MUsd: 7.5,
    cache: {
      supported: true,
      readPer1MUsd: 0.075,
      writePer1MUsd: 1.5,
      minPrefixTokens: null,
      sourceUrl: GEMINI_SOURCE,
      note: "Implicit caching only; modelled writes at the standard input price (no separate write fee published).",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 0.75,
      outputPer1MUsd: 3.75,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: GEMINI_SOURCE,
      note: "Batch table publishes a batch context-caching price ($0.0375).",
    },
    pricingSourceUrl: GEMINI_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Positioned for high-volume, speed-sensitive workloads. Standard paid-tier rates.",
  },
  {
    id: "google-gemini-3-5-flash-lite",
    providerId: "google-gemini",
    displayName: "Gemini 3.5 Flash-Lite",
    apiModelId: "gemini-3.5-flash-lite",
    tierLabel: "economy",
    contextWindowTokens: null,
    inputPer1MUsd: 0.3,
    outputPer1MUsd: 2.5,
    cache: {
      supported: true,
      readPer1MUsd: 0.03,
      writePer1MUsd: 0.3,
      minPrefixTokens: null,
      sourceUrl: GEMINI_SOURCE,
      note: "Cache read $0.03; explicit-context storage ($1/1M tokens/hour) is excluded from the token model. Modelled writes at standard input price.",
    },
    batch: {
      supported: true,
      inputPer1MUsd: 0.15,
      outputPer1MUsd: 1.25,
      maxDelayHours: 24,
      stacksWithCache: true,
      sourceUrl: GEMINI_SOURCE,
      note: "Batch table publishes a batch context-caching price ($0.015).",
    },
    pricingSourceUrl: GEMINI_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Text/image/video/audio input rate used; audio input is priced higher ($0.50) and not modelled separately. Standard paid-tier rates.",
  },
  // ---- Mistral ----
  {
    id: "mistral-large-4",
    providerId: "mistral",
    displayName: "Mistral Large 4",
    apiModelId: "mistral-large-4-0",
    tierLabel: "flagship",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 0.7,
    outputPer1MUsd: 2.1,
    cache: {
      supported: true,
      readPer1MUsd: 0.07,
      writePer1MUsd: 0.7,
      minPrefixTokens: null,
      sourceUrl: MISTRAL_SOURCE,
      note: "Cached-input price published ($0.07); no separate write fee published, so modelled writes use the standard input price.",
    },
    batch: unsupportedBatch(
      "Batching feature exists on the model page, but no batch token price was published on the checked pricing page; batch savings are not calculated.",
    ),
    pricingSourceUrl: MISTRAL_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Open-weight hybrid instruct/reasoning MoE; alias `mistral-large` also exists.",
  },
  {
    id: "mistral-small-4",
    providerId: "mistral",
    displayName: "Mistral Small 4",
    apiModelId: "mistral-small-4-0-26-03",
    tierLabel: "mid",
    contextWindowTokens: 256_000,
    inputPer1MUsd: 0.15,
    outputPer1MUsd: 0.6,
    cache: unsupportedCache(
      "No cached-input price published for this model on the checked pricing page; caching savings are not calculated.",
    ),
    batch: unsupportedBatch(
      "Batch token price not published on the checked pricing page; batch savings are not calculated.",
    ),
    pricingSourceUrl: MISTRAL_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Aliases `mistral-small-2603` / `mistral-small-latest` also exist.",
  },
  {
    id: "mistral-ministral-3-3b",
    providerId: "mistral",
    displayName: "Ministral 3 (3B)",
    apiModelId: "ministral-3-3b-25-12",
    tierLabel: "economy",
    contextWindowTokens: 256_000,
    inputPer1MUsd: 0.1,
    outputPer1MUsd: 0.1,
    cache: unsupportedCache(
      "No cached-input price published for this model on the checked pricing page.",
    ),
    batch: unsupportedBatch(
      "Batch token price not published on the checked pricing page; batch savings are not calculated.",
    ),
    pricingSourceUrl: MISTRAL_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "3B edge-oriented model; aliases `ministral-3b-2512` / `ministral-3b-latest` also exist.",
  },
  // ---- DeepSeek (PEAK rates basis; off-peak is half) ----
  {
    id: "deepseek-v4-pro",
    providerId: "deepseek",
    displayName: "DeepSeek V4 Pro",
    apiModelId: "deepseek-v4-pro",
    tierLabel: "flagship",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 1.32,
    outputPer1MUsd: 3.96,
    cache: {
      supported: true,
      readPer1MUsd: 0.044,
      writePer1MUsd: 1.32,
      minPrefixTokens: null,
      sourceUrl: DEEPSEEK_SOURCE,
      note: "Peak cache-hit $0.044; cache misses (incl. first write) bill at the peak input price $1.32. Off-peak rates are half of peak.",
    },
    batch: unsupportedBatch(
      "No batch token pricing published on the checked pricing page; batch savings are not calculated.",
    ),
    pricingSourceUrl: DEEPSEEK_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "PEAK-hour list rates used as the conservative basis (Mon-Fri peak windows qualify; all other times are half price).",
  },
  {
    id: "deepseek-flash",
    providerId: "deepseek",
    displayName: "DeepSeek V4.1 Flash",
    apiModelId: "deepseek-flash",
    tierLabel: "mid",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 0.3,
    outputPer1MUsd: 1.2,
    cache: {
      supported: true,
      readPer1MUsd: 0.006,
      writePer1MUsd: 0.3,
      minPrefixTokens: null,
      sourceUrl: DEEPSEEK_SOURCE,
      note: "Peak cache-hit $0.006; cache misses bill at peak input $0.30. Off-peak is half.",
    },
    batch: unsupportedBatch(
      "No batch token pricing published on the checked pricing page; batch savings are not calculated.",
    ),
    pricingSourceUrl: DEEPSEEK_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Served by DeepSeek-V4.1-Flash-1214 (thinking + non-thinking modes); vision supported.",
  },
  {
    id: "deepseek-flash-vision",
    providerId: "deepseek",
    displayName: "DeepSeek V4 Flash Vision (legacy name)",
    apiModelId: "deepseek-v4-flash-vision-exp",
    tierLabel: "economy",
    contextWindowTokens: 1_000_000,
    inputPer1MUsd: 0.3,
    outputPer1MUsd: 1.2,
    cache: {
      supported: true,
      readPer1MUsd: 0.006,
      writePer1MUsd: 0.3,
      minPrefixTokens: null,
      sourceUrl: DEEPSEEK_SOURCE,
      note: "Same backend and Flash peak pricing as deepseek-flash (cache-hit $0.006).",
    },
    batch: unsupportedBatch(
      "No batch token pricing published on the checked pricing page; batch savings are not calculated.",
    ),
    pricingSourceUrl: DEEPSEEK_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "Legacy accepted API name: requests are served by DeepSeek-V4.1-Flash-1214 and billed at Flash pricing per the checked page. Included because DeepSeek currently lists only two priced API models; this is the third accepted name, not a distinct backend.",
  },
  // ---- Groq (hosted open-weight) ----
  {
    id: "groq-gpt-oss-120b",
    providerId: "groq",
    displayName: "GPT-OSS 120B (Groq)",
    apiModelId: "openai/gpt-oss-120b",
    tierLabel: "flagship",
    contextWindowTokens: 131_072,
    inputPer1MUsd: 0.33,
    outputPer1MUsd: 0.71,
    cache: unsupportedCache(
      "Groq documents prompt caching, but no per-token cache read/write prices were published on the checked models page; caching savings are not calculated.",
    ),
    batch: unsupportedBatch(
      "Groq documents batch/flex processing, but no batch token prices were published on the checked models page; batch savings are not calculated.",
    ),
    pricingSourceUrl: GROQ_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "OpenAI open-weight 120B model hosted on Groq; production model with published self-serve pricing.",
  },
  {
    id: "groq-qwen3-8-27b",
    providerId: "groq",
    displayName: "Qwen3.8 27B (Groq, preview)",
    apiModelId: "qwen/qwen3.8-27b",
    tierLabel: "mid",
    contextWindowTokens: 131_072,
    inputPer1MUsd: 0.8,
    outputPer1MUsd: 4.0,
    cache: unsupportedCache(
      "No cache token prices published on the checked models page; caching savings are not calculated.",
    ),
    batch: unsupportedBatch(
      "No batch token prices published on the checked models page; batch savings are not calculated.",
    ),
    pricingSourceUrl: GROQ_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "PREVIEW model on Groq (for evaluation, may change with short notice) with published pricing. Treat recommendations involving it as provisional.",
  },
  {
    id: "groq-gpt-oss-20b",
    providerId: "groq",
    displayName: "GPT-OSS 20B (Groq)",
    apiModelId: "openai/gpt-oss-20b",
    tierLabel: "economy",
    contextWindowTokens: 131_072,
    inputPer1MUsd: 0.17,
    outputPer1MUsd: 0.36,
    cache: unsupportedCache(
      "Groq documents prompt caching, but no per-token cache read/write prices were published on the checked models page; caching savings are not calculated.",
    ),
    batch: unsupportedBatch(
      "Groq documents batch/flex processing, but no batch token prices were published on the checked models page; batch savings are not calculated.",
    ),
    pricingSourceUrl: GROQ_SOURCE,
    pricingCheckedAt: CATALOG_LAST_VERIFIED_AT,
    note: "OpenAI open-weight 20B model hosted on Groq; production model with published self-serve pricing.",
  },
];

export function getCatalogModelById(id: string): CatalogModel | undefined {
  return CATALOG_MODELS.find((model) => model.id === id);
}

export function findCatalogModel(
  providerId: ProviderId,
  apiModelId: string,
): CatalogModel | undefined {
  return CATALOG_MODELS.find(
    (model) =>
      model.providerId === providerId && model.apiModelId === apiModelId,
  );
}

export function getCatalogModelsByProvider(
  providerId: ProviderId,
): CatalogModel[] {
  return CATALOG_MODELS.filter((model) => model.providerId === providerId);
}
