import { describe, expect, it } from "vitest";
import {
  apiErrorResponseSchema,
  apiSuccessSchema,
} from "./api";
import { workloadLineSchema } from "./workload";

describe("API response envelopes", () => {
  it("accepts a success envelope carrying validated data", () => {
    const schema = apiSuccessSchema(workloadLineSchema);
    const result = schema.safeParse({
      ok: true,
      data: {
        id: "line-1",
        providerId: "openai",
        modelId: "example-model-id",
        requestsPerMonth: 1000,
        averageInputTokens: 100,
        averageOutputTokens: 50,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0,
        batchEligibleShare: 0,
      },
    });
    expect(result.success).toBe(true);
  });

  it("accepts a known error code and rejects unknown codes", () => {
    expect(
      apiErrorResponseSchema.safeParse({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Input is invalid." },
      }).success,
    ).toBe(true);

    expect(
      apiErrorResponseSchema.safeParse({
        ok: false,
        error: { code: "OOPS", message: "Something broke." },
      }).success,
    ).toBe(false);
  });
});
