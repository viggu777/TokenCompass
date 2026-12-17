/**
 * Shared domain constants.
 *
 * These values are the single source of truth for enums and defensible input
 * bounds used by both the browser UI and server-side validation. Bounds are
 * deliberately generous (they reject impossible or abusive input, not normal
 * teams) and are documented in README/ARCHITECTURE when limits change.
 */

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

/**
 * Providers supported by the MVP. `groq` is the hosted open-weight provider.
 * A provider ID identifies the API the model is billed through; the exact
 * model ID is validated against the versioned catalog (Prompt 3), not here.
 */
export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google-gemini",
  "mistral",
  "deepseek",
  "groq",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export interface ProviderOption {
  id: ProviderId;
  label: string;
}

export const PROVIDERS: readonly ProviderOption[] = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google-gemini", label: "Google Gemini" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "groq", label: "Groq (hosted open-weight)" },
] as const;

/** How an extracted field relates to the user's own words. */
export const FIELD_ORIGINS = ["explicit", "inferred", "missing"] as const;

/** Optional lead-capture spend bands (USD per month). Refined in Prompt 9. */
export const SPEND_BANDS = [
  "under_1k",
  "1k_10k",
  "10k_100k",
  "over_100k",
] as const;

/** Stable machine-readable API error codes (ARCHITECTURE.md section 10). */
export const API_ERROR_CODES = [
  "VALIDATION_ERROR",
  "RATE_LIMITED",
  "LLM_UNAVAILABLE",
  "LLM_BUDGET_EXHAUSTED",
  "REPORT_NOT_FOUND",
  "EMAIL_DELIVERY_FAILED",
  "INTERNAL_ERROR",
] as const;

/** Version of the plain-English extraction response contract. */
export const EXTRACTION_SCHEMA_VERSION = "1.0.0" as const;

/**
 * Input bounds. Rationale:
 * - Workload lines capped at 10 so one anonymous request cannot create
 *   unbounded calculation work.
 * - 1B requests/month (~385/sec sustained) is far above normal team volume.
 * - 10M average tokens/request covers long-context workloads without
 *   accepting absurd values.
 * - Shares are fractions in [0, 1].
 */
export const LIMITS = {
  MAX_WORKLOAD_LINES: 10,
  MAX_REQUESTS_PER_MONTH: 1_000_000_000,
  MAX_AVERAGE_TOKENS: 10_000_000,
  MAX_TEXT_CHARS: 4_000,
  MAX_ID_CHARS: 128,
  MAX_MODEL_ID_CHARS: 128,
  MAX_WARNINGS: 20,
  MAX_WARNING_CHARS: 500,
  MAX_ASSUMPTIONS: 50,
  MAX_ASSUMPTION_CHARS: 500,
  MAX_EMAIL_CHARS: 254,
  MAX_COMPANY_NAME_CHARS: 200,
  MAX_ROLE_CHARS: 100,
  MIN_SLUG_CHARS: 16,
  MAX_SLUG_CHARS: 64,
  MAX_VERSION_CHARS: 64,
  MAX_MONEY_USD: 1_000_000_000_000,
  MAX_ERROR_CHARS: 500,
} as const;
