import { z } from "zod";
import {
  LIMITS,
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "../domain/constants";
import {
  averageTokensSchema,
  modelIdSchema,
  monthlyRequestsSchema,
} from "./workload";

/**
 * Public report contracts.
 *
 * PRIVACY INVARIANT: these shapes intentionally have no email, company name,
 * role, spend band, IP, or any other lead field, and every object is strict
 * so an accidental PII key is rejected at validation time instead of being
 * persisted into a public snapshot. Never add lead fields here.
 */

/** Unguessable public identifier (generated with >=128 bits of entropy). */
export const publicSlugSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]+$/, "Slug may only contain letters, digits, '_' and '-'")
  .min(LIMITS.MIN_SLUG_CHARS)
  .max(LIMITS.MAX_SLUG_CHARS);

/** USD amount. Internal math stays unrounded; rounding is display-only. */
export const usdSchema = z
  .number()
  .min(0)
  .max(LIMITS.MAX_MONEY_USD);

/**
 * Actual incremental savings (USD/month) attributed to each lever, already
 * sequenced by the engine so they sum to baseline - optimized (Prompt 4).
 * Negative contributions are impossible by construction.
 */
export const leverContributionsSchema = z.strictObject({
  modelDowngradeUsd: usdSchema,
  routingUsd: usdSchema,
  cachingUsd: usdSchema,
  batchUsd: usdSchema,
  meterlineUsd: usdSchema,
});

export const publicReportLineSchema = z.strictObject({
  providerId: z.enum(PROVIDER_IDS),
  modelId: modelIdSchema,
  recommendedModelId: modelIdSchema.nullable(),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  requestsPerMonth: monthlyRequestsSchema,
  averageInputTokens: averageTokensSchema,
  averageOutputTokens: averageTokensSchema,
  baselineMonthlyUsd: usdSchema,
  optimizedMonthlyUsd: usdSchema,
  meterlineMonthlyUsd: usdSchema,
  leverContributionsUsd: leverContributionsSchema,
});

export type PublicReportLine = z.infer<typeof publicReportLineSchema>;

/** PII-free snapshot persisted for a public report and rendered at /report/[slug]. */
export const publicReportSummarySchema = z.strictObject({
  slug: publicSlugSchema,
  catalogVersion: z.string().trim().min(1).max(LIMITS.MAX_VERSION_CHARS),
  engineVersion: z.string().trim().min(1).max(LIMITS.MAX_VERSION_CHARS),
  createdAt: z.iso.datetime(),
  lines: z
    .array(publicReportLineSchema)
    .min(1)
    .max(LIMITS.MAX_WORKLOAD_LINES),
  totals: z.strictObject({
    baselineMonthlyUsd: usdSchema,
    optimizedMonthlyUsd: usdSchema,
    meterlineMonthlyUsd: usdSchema,
  }),
  assumptions: z
    .array(z.string().trim().min(1).max(LIMITS.MAX_ASSUMPTION_CHARS))
    .max(LIMITS.MAX_ASSUMPTIONS),
});

export type PublicReportSummary = z.infer<typeof publicReportSummarySchema>;
