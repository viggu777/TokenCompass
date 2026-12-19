import { describe, expect, it } from "vitest";
import { runCostEngine } from "../engine/costEngine";
import type { WorkloadLine } from "../domain/types";
import { publicReportSummarySchema } from "../validation/report";
import {
  buildPublicReportSummary,
  generateReportSlug,
  toReportInsertRow,
} from "./buildSummary";

const line: WorkloadLine = {
  id: "line-1",
  providerId: "anthropic",
  modelId: "claude-sonnet-5-5",
  requestsPerMonth: 40_000,
  averageInputTokens: 1_200,
  averageOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.4,
  batchEligibleShare: 0.1,
};

function collectKeys(value: unknown, into: Set<string>): void {
  if (Array.isArray(value)) {
    value.forEach((item) => collectKeys(item, into));
  } else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      into.add(key);
      collectKeys(child, into);
    }
  }
}

describe("public report snapshot", () => {
  it("builds a schema-valid, PII-free summary from an engine result", () => {
    const engineResult = runCostEngine([line]);
    const summary = buildPublicReportSummary(
      engineResult,
      [line],
      generateReportSlug(),
      "2026-12-20T10:00:00.000Z",
    );

    const parsed = publicReportSummarySchema.safeParse(summary);
    expect(parsed.success).toBe(true);

    const keys = new Set<string>();
    collectKeys(summary, keys);
    for (const forbidden of ["email", "companyName", "company_name", "role", "monthlySpendBand", "ip", "lead"]) {
      expect(keys.has(forbidden)).toBe(false);
    }
    expect(JSON.stringify(summary)).not.toContain("@");

    expect(summary.totals.baselineMonthlyUsd).toBeCloseTo(
      engineResult.totals.baselineMonthlyUsd,
      6,
    );
    expect(summary.lines[0].recommendedModelId).toBeTruthy();

    const row = toReportInsertRow(summary);
    expect(row.public_slug).toBe(summary.slug);
    expect(row.public_snapshot).toEqual(summary);
  });

  it("generates 128-bit slugs that pass the public slug schema", () => {
    for (let i = 0; i < 20; i++) {
      const slug = generateReportSlug();
      expect(slug).toHaveLength(22);
      expect(publicReportSummarySchema.shape.slug.safeParse(slug).success).toBe(true);
    }
    expect(generateReportSlug()).not.toBe(generateReportSlug());
  });
});
