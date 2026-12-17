import { z } from "zod";
import {
  LIMITS,
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "../domain/constants";

/**
 * Reviewed workload contracts.
 *
 * A WorkloadLine is the complete, user-reviewed input to the cost engine.
 * Schemas are strict objects: unknown keys are rejected, never silently
 * passed through to calculation or persistence.
 *
 * TODO (Prompt 3): modelId membership is checked against the versioned
 * catalog once it exists. Until then only its shape/length is validated.
 */

/** Client-generated stable ID for a workload line (e.g. crypto.randomUUID()). */
export const workloadLineIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(LIMITS.MAX_ID_CHARS);

export const modelIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(LIMITS.MAX_MODEL_ID_CHARS);

/** Whole requests per month; at least 1, decimals rejected. */
export const monthlyRequestsSchema = z
  .number()
  .int()
  .min(1)
  .max(LIMITS.MAX_REQUESTS_PER_MONTH);

/**
 * Average tokens per request. Decimals are allowed because an average is
 * not necessarily a whole number; NaN/Infinity are rejected by z.number().
 */
export const averageTokensSchema = z
  .number()
  .min(0)
  .max(LIMITS.MAX_AVERAGE_TOKENS);

/** Fraction in [0, 1], e.g. repeated-prefix share or batch-eligible share. */
export const shareSchema = z.number().min(0).max(1);

export const workloadLineSchema = z.strictObject({
  id: workloadLineIdSchema,
  providerId: z.enum(PROVIDER_IDS),
  modelId: modelIdSchema,
  requestsPerMonth: monthlyRequestsSchema,
  averageInputTokens: averageTokensSchema,
  averageOutputTokens: averageTokensSchema,
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: shareSchema,
  batchEligibleShare: shareSchema,
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;

/** The complete workload submitted for calculation: 1..10 reviewed lines. */
export const reviewedWorkloadSchema = z.strictObject({
  lines: z
    .array(workloadLineSchema)
    .min(1)
    .max(LIMITS.MAX_WORKLOAD_LINES),
});

export type ReviewedWorkload = z.infer<typeof reviewedWorkloadSchema>;
