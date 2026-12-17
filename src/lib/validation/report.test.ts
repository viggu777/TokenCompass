import { describe, expect, it } from "vitest";
import { leadPayloadSchema } from "./lead";
import { publicReportSummarySchema } from "./report";

const slug = "Ab3dEf7Gh1JkLmN5QrSt";

const validSummary = {
  slug,
  catalogVersion: "2026-12-17.1",
  engineVersion: "1.0.0",
  createdAt: "2026-12-17T10:00:00.000Z",
  lines: [
    {
      providerId: "openai",
      modelId: "example-model-id",
      recommendedModelId: null,
      taskType: "chat",
      qualityRequirement: "good_enough",
      requestsPerMonth: 40_000,
      averageInputTokens: 1_200,
      averageOutputTokens: 300,
      baselineMonthlyUsd: 100,
      optimizedMonthlyUsd: 90,
      meterlineMonthlyUsd: 72,
      leverContributionsUsd: {
        modelDowngradeUsd: 10,
        routingUsd: 0,
        cachingUsd: 0,
        batchUsd: 0,
        meterlineUsd: 18,
      },
    },
  ],
  totals: {
    baselineMonthlyUsd: 100,
    optimizedMonthlyUsd: 90,
    meterlineMonthlyUsd: 72,
  },
  assumptions: ["Routing split is an editable scenario assumption."],
};

describe("publicReportSummarySchema (PII-free by construction)", () => {
  it("accepts a valid public summary", () => {
    expect(publicReportSummarySchema.safeParse(validSummary).success).toBe(
      true,
    );
  });

  it("rejects lead PII keys anywhere in the public shape", () => {
    expect(
      publicReportSummarySchema.safeParse({
        ...validSummary,
        email: "lead@example.com",
      }).success,
    ).toBe(false);

    const [line] = validSummary.lines;
    expect(
      publicReportSummarySchema.safeParse({
        ...validSummary,
        lines: [{ ...line, companyName: "Example Inc" }],
      }).success,
    ).toBe(false);
  });

  it("rejects short slugs and negative money", () => {
    expect(
      publicReportSummarySchema.safeParse({ ...validSummary, slug: "short" })
        .success,
    ).toBe(false);
    expect(
      publicReportSummarySchema.safeParse({
        ...validSummary,
        totals: { ...validSummary.totals, baselineMonthlyUsd: -1 },
      }).success,
    ).toBe(false);
  });
});

describe("leadPayloadSchema (private shape)", () => {
  it("accepts a minimal lead and normalizes email casing", () => {
    const result = leadPayloadSchema.safeParse({
      email: "Lead.User@Example.COM",
      reportSlug: slug,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("lead.user@example.com");
      expect(result.data.companyName).toBeUndefined();
    }
  });

  it("accepts optional company, role, and spend band", () => {
    expect(
      leadPayloadSchema.safeParse({
        email: "a@example.com",
        companyName: "Example Inc",
        role: "Engineering Lead",
        monthlySpendBand: "1k_10k",
        reportSlug: slug,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid email, unknown spend band, and empty company name", () => {
    expect(
      leadPayloadSchema.safeParse({ email: "not-an-email", reportSlug: slug })
        .success,
    ).toBe(false);
    expect(
      leadPayloadSchema.safeParse({
        email: "a@example.com",
        monthlySpendBand: "huge",
        reportSlug: slug,
      }).success,
    ).toBe(false);
    expect(
      leadPayloadSchema.safeParse({
        email: "a@example.com",
        companyName: "   ",
        reportSlug: slug,
      }).success,
    ).toBe(false);
  });
});
