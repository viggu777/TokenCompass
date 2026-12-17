import { describe, expect, it } from "vitest";
import {
  reviewedWorkloadSchema,
  workloadLineSchema,
  type WorkloadLine,
} from "./workload";

const validLine: WorkloadLine = {
  id: "line-1",
  providerId: "openai",
  modelId: "example-model-id",
  requestsPerMonth: 40_000,
  averageInputTokens: 1_200,
  averageOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.4,
  batchEligibleShare: 0.1,
};

describe("workloadLineSchema", () => {
  it("accepts a valid workload line", () => {
    const result = workloadLineSchema.safeParse(validLine);
    expect(result.success).toBe(true);
  });

  it("rejects negative and fractional monthly requests", () => {
    expect(
      workloadLineSchema.safeParse({ ...validLine, requestsPerMonth: -1 })
        .success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...validLine, requestsPerMonth: 1.5 })
        .success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...validLine, requestsPerMonth: 0 })
        .success,
    ).toBe(false);
  });

  it("rejects NaN and Infinity token values", () => {
    expect(
      workloadLineSchema.safeParse({ ...validLine, averageInputTokens: NaN })
        .success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({
        ...validLine,
        averageOutputTokens: Infinity,
      }).success,
    ).toBe(false);
  });

  it("rejects impossible shares outside [0, 1]", () => {
    expect(
      workloadLineSchema.safeParse({ ...validLine, repeatedPrefixShare: 1.01 })
        .success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...validLine, batchEligibleShare: -0.1 })
        .success,
    ).toBe(false);
  });

  it("rejects unknown provider, task type, and quality requirement", () => {
    expect(
      workloadLineSchema.safeParse({ ...validLine, providerId: "unknown" })
        .success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...validLine, taskType: "essay" })
        .success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({
        ...validLine,
        qualityRequirement: "best_possible",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown extra keys (strict object)", () => {
    expect(
      workloadLineSchema.safeParse({ ...validLine, email: "a@example.com" })
        .success,
    ).toBe(false);
  });
});

describe("reviewedWorkloadSchema", () => {
  it("accepts 1 to 10 lines and rejects 0 and 11", () => {
    expect(reviewedWorkloadSchema.safeParse({ lines: [validLine] }).success)
      .toBe(true);

    const tenLines = Array.from({ length: 10 }, (_, i) => ({
      ...validLine,
      id: `line-${i}`,
    }));
    expect(reviewedWorkloadSchema.safeParse({ lines: tenLines }).success)
      .toBe(true);

    expect(reviewedWorkloadSchema.safeParse({ lines: [] }).success).toBe(
      false,
    );
    expect(
      reviewedWorkloadSchema.safeParse({
        lines: [...tenLines, { ...validLine, id: "line-11" }],
      }).success,
    ).toBe(false);
  });
});
