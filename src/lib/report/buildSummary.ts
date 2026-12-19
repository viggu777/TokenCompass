import { CATALOG_VERSION, getCatalogModelById } from "../catalog/models";
import type { CostEngineResult } from "../engine/costEngine";
import type { WorkloadLine } from "../domain/types";
import type { PublicReportSummary } from "../validation/report";
import type { ReportInsertRow } from "../supabase/rest";

/** Bump when engine calculation rules change (stored on every report). */
export const ENGINE_VERSION = "1.0.0" as const;

/** 128-bit random public slug (base64url, 22 chars). */
export function generateReportSlug(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

/**
 * Build the PII-free public snapshot from an engine result + reviewed
 * inputs. This is the ONLY shape allowed into public.reports — it is
 * validated by publicReportSummarySchema (strict) before insert in the
 * API route, and it structurally cannot contain email/company/role/IP.
 */
export function buildPublicReportSummary(
  engineResult: CostEngineResult,
  inputLines: readonly WorkloadLine[],
  slug: string,
  createdAt: string,
): PublicReportSummary {
  const inputById = new Map(inputLines.map((line) => [line.id, line]));

  return {
    slug,
    catalogVersion: CATALOG_VERSION,
    engineVersion: ENGINE_VERSION,
    createdAt,
    lines: engineResult.lines.map((line) => {
      const input = inputById.get(line.lineId);
      const selected = getCatalogModelById(line.selectedCatalogModelId);
      return {
        providerId: line.providerId,
        modelId: line.modelId,
        recommendedModelId: selected?.apiModelId ?? null,
        taskType: line.taskType,
        qualityRequirement: line.qualityRequirement,
        requestsPerMonth: input?.requestsPerMonth ?? 0,
        averageInputTokens: input?.averageInputTokens ?? 0,
        averageOutputTokens: input?.averageOutputTokens ?? 0,
        baselineMonthlyUsd: line.baselineMonthlyUsd,
        optimizedMonthlyUsd: line.optimizedMonthlyUsd,
        meterlineMonthlyUsd: line.meterlineMonthlyUsd,
        leverContributionsUsd: {
          modelDowngradeUsd: line.contributionsUsd.modelDowngradeUsd,
          routingUsd: line.contributionsUsd.routingUsd,
          cachingUsd: line.contributionsUsd.cachingUsd,
          batchUsd: line.contributionsUsd.batchUsd,
          meterlineUsd: line.contributionsUsd.meterlineUsd,
        },
      };
    }),
    totals: {
      baselineMonthlyUsd: engineResult.totals.baselineMonthlyUsd,
      optimizedMonthlyUsd: engineResult.totals.optimizedMonthlyUsd,
      meterlineMonthlyUsd: engineResult.totals.meterlineMonthlyUsd,
    },
    assumptions: engineResult.assumptions,
  };
}

export function toReportInsertRow(
  summary: PublicReportSummary,
): ReportInsertRow {
  return {
    public_slug: summary.slug,
    public_snapshot: summary,
    baseline_monthly_usd: summary.totals.baselineMonthlyUsd,
    optimized_monthly_usd: summary.totals.optimizedMonthlyUsd,
    meterline_monthly_usd: summary.totals.meterlineMonthlyUsd,
    catalog_version: summary.catalogVersion,
    engine_version: summary.engineVersion,
  };
}
