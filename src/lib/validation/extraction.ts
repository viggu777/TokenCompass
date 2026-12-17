import { z } from "zod";
import {
  EXTRACTION_SCHEMA_VERSION,
  LIMITS,
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "../domain/constants";
import type { ExtractedField } from "../domain/types";
import {
  averageTokensSchema,
  modelIdSchema,
  monthlyRequestsSchema,
  shareSchema,
} from "./workload";

/**
 * Plain-English extraction contracts (the only LLM-built payload).
 *
 * Every field carries provenance. The discriminated union on `origin`
 * enforces the core anti-fabrication invariant at validation time:
 * - explicit/inferred  -> value must be present and valid
 * - missing            -> value must be null (never a guessed default)
 */

function extractedField<T extends z.ZodType>(valueSchema: T) {
  return z.discriminatedUnion("origin", [
    z.strictObject({
      value: valueSchema,
      origin: z.literal("explicit"),
    }),
    z.strictObject({
      value: valueSchema,
      origin: z.literal("inferred"),
    }),
    z.strictObject({
      value: z.null(),
      origin: z.literal("missing"),
    }),
  ]);
}

/** Typed helpers for building valid extracted fields (server-side, Prompt 6). */
export function explicitField<T>(value: T): ExtractedField<T> {
  return { value, origin: "explicit" };
}

export function inferredField<T>(value: T): ExtractedField<T> {
  return { value, origin: "inferred" };
}

export function missingField<T>(): ExtractedField<T> {
  return { value: null, origin: "missing" };
}

/** One workload line as extracted from prose, before user review. */
export const extractedWorkloadDraftSchema = z.strictObject({
  providerId: extractedField(z.enum(PROVIDER_IDS)),
  modelId: extractedField(modelIdSchema),
  requestsPerMonth: extractedField(monthlyRequestsSchema),
  averageInputTokens: extractedField(averageTokensSchema),
  averageOutputTokens: extractedField(averageTokensSchema),
  taskType: extractedField(z.enum(TASK_TYPES)),
  qualityRequirement: extractedField(z.enum(QUALITY_REQUIREMENTS)),
  repeatedPrefixShare: extractedField(shareSchema),
  batchEligibleShare: extractedField(shareSchema),
});

export type ExtractedWorkloadDraft = z.infer<
  typeof extractedWorkloadDraftSchema
>;

/** POST /api/intake/parse request body. */
export const extractionRequestSchema = z.strictObject({
  text: z.string().trim().min(1).max(LIMITS.MAX_TEXT_CHARS),
});

export type ExtractionRequest = z.infer<typeof extractionRequestSchema>;

/** POST /api/intake/parse success body: editable draft plus warnings. */
export const extractionResponseSchema = z.strictObject({
  schemaVersion: z.literal(EXTRACTION_SCHEMA_VERSION),
  lines: z
    .array(extractedWorkloadDraftSchema)
    .min(1)
    .max(LIMITS.MAX_WORKLOAD_LINES),
  warnings: z
    .array(z.string().trim().min(1).max(LIMITS.MAX_WARNING_CHARS))
    .max(LIMITS.MAX_WARNINGS),
});

export type ExtractionResponse = z.infer<typeof extractionResponseSchema>;
