import type { QualityRequirement, TaskType } from "../domain/types";

/**
 * Task-specific quality placements (Prompt 3). Read MODEL_TIERS.md for the
 * evidence basis, sources, and judgment notes behind every placement.
 *
 * Placement meanings:
 * - frontier: frontier-class quality for this task today.
 * - mid: strong, defensible default for this task.
 * - economy: adequate for simple/high-volume shapes of this task; only
 *   eligible as a primary recommendation under `cheapest_that_works`
 *   (or as the clearly-labelled easy-request routing cohort).
 * - not_recommended: do not recommend for this task.
 * - insufficient_evidence: checked sources do not support a defensible
 *   placement; never recommended.
 */
export type TierPlacement =
  | "frontier"
  | "mid"
  | "economy"
  | "not_recommended"
  | "insufficient_evidence";

type TierRow = Record<TaskType, TierPlacement>;

/** Order: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step */
function row(
  chat: TierPlacement,
  classificationExtraction: TierPlacement,
  summarisation: TierPlacement,
  codeGeneration: TierPlacement,
  ragQa: TierPlacement,
  agenticMultiStep: TierPlacement,
): TierRow {
  return {
    chat,
    classification_extraction: classificationExtraction,
    summarisation,
    code_generation: codeGeneration,
    rag_qa: ragQa,
    agentic_multi_step: agenticMultiStep,
  };
}

const F = "frontier" satisfies TierPlacement;
const M = "mid" satisfies TierPlacement;
const E = "economy" satisfies TierPlacement;
const NR = "not_recommended" satisfies TierPlacement;
const IE = "insufficient_evidence" satisfies TierPlacement;

export const TASK_TIER_MATRIX: Readonly<Record<string, TierRow>> = {
  // OpenAI
  "openai-gpt-6-3-astra": row(F, F, F, F, F, F),
  "openai-gpt-6-1-terra": row(F, F, F, M, F, M),
  "openai-gpt-6-luna": row(M, M, M, NR, E, NR),
  // Anthropic
  "anthropic-claude-fable-5-2": row(F, F, F, F, F, F),
  "anthropic-claude-sonnet-5-5": row(F, F, F, F, F, M),
  "anthropic-claude-haiku-5-5": row(E, M, M, NR, E, NR),
  // Google Gemini
  "google-gemini-4-carbon": row(F, F, F, F, F, F),
  "google-gemini-helium": row(M, F, F, M, M, M),
  "google-gemini-3-5-flash-lite": row(E, E, E, NR, E, IE),
  // Mistral
  "mistral-large-4": row(F, F, F, F, F, F),
  "mistral-small-4": row(M, M, M, M, M, E),
  "mistral-ministral-3-3b": row(E, E, E, NR, NR, NR),
  // DeepSeek
  "deepseek-v4-pro": row(M, M, M, F, F, F),
  "deepseek-flash": row(M, M, M, E, M, NR),
  // Same backend/pricing as deepseek-flash (legacy accepted name).
  "deepseek-flash-vision": row(M, M, M, E, M, NR),
  // Groq hosted open-weight
  "groq-gpt-oss-120b": row(F, F, M, M, M, E),
  // Preview model: only simple-task economy placements are defensible.
  "groq-qwen3-8-27b": row(IE, E, E, IE, IE, IE),
  "groq-gpt-oss-20b": row(E, E, E, NR, E, NR),
};

export function getTierPlacement(
  catalogModelId: string,
  taskType: TaskType,
): TierPlacement {
  return TASK_TIER_MATRIX[catalogModelId]?.[taskType] ?? "insufficient_evidence";
}

const TIER_RANK: Record<TierPlacement, number> = {
  frontier: 3,
  mid: 2,
  economy: 1,
  not_recommended: 0,
  insufficient_evidence: 0,
};

/**
 * Whether a placement may be recommended as the primary model for a quality
 * requirement:
 * - must_stay_frontier: frontier placements only.
 * - good_enough: frontier or mid placements.
 * - cheapest_that_works: frontier, mid, or economy placements.
 * not_recommended / insufficient_evidence are never eligible.
 */
export function isEligibleForQuality(
  placement: TierPlacement,
  qualityRequirement: QualityRequirement,
): boolean {
  const rank = TIER_RANK[placement];
  switch (qualityRequirement) {
    case "must_stay_frontier":
      return placement === "frontier";
    case "good_enough":
      return rank >= TIER_RANK.mid;
    case "cheapest_that_works":
      return rank >= TIER_RANK.economy;
  }
}
