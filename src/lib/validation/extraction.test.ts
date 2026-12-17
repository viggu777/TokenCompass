import { describe, expect, it } from "vitest";
import { EXTRACTION_SCHEMA_VERSION } from "../domain/constants";
import {
  extractedWorkloadDraftSchema,
  extractionRequestSchema,
  extractionResponseSchema,
  explicitField,
  inferredField,
  missingField,
} from "./extraction";

const validDraft = {
  providerId: explicitField("openai"),
  modelId: inferredField("example-model-id"),
  requestsPerMonth: explicitField(40_000),
  averageInputTokens: missingField<number>(),
  averageOutputTokens: missingField<number>(),
  taskType: inferredField("chat"),
  qualityRequirement: missingField<"must_stay_frontier">(),
  repeatedPrefixShare: missingField<number>(),
  batchEligibleShare: missingField<number>(),
};

describe("extractionResponseSchema", () => {
  it("accepts a valid draft and preserves provenance, incl. missing tokens", () => {
    const result = extractionResponseSchema.safeParse({
      schemaVersion: EXTRACTION_SCHEMA_VERSION,
      lines: [validDraft],
      warnings: ["Token counts were not stated; please confirm them."],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      const [line] = result.data.lines;
      expect(line.providerId).toEqual({ value: "openai", origin: "explicit" });
      expect(line.taskType).toEqual({ value: "chat", origin: "inferred" });
      expect(line.averageInputTokens).toEqual({
        value: null,
        origin: "missing",
      });
    }
  });

  it("rejects missing provenance carrying a non-null (fabricated) value", () => {
    const result = extractedWorkloadDraftSchema.safeParse({
      ...validDraft,
      averageInputTokens: { value: 500, origin: "missing" },
    });
    expect(result.success).toBe(false);
  });

  it("rejects explicit/inferred provenance carrying null", () => {
    expect(
      extractedWorkloadDraftSchema.safeParse({
        ...validDraft,
        providerId: { value: null, origin: "explicit" },
      }).success,
    ).toBe(false);
    expect(
      extractedWorkloadDraftSchema.safeParse({
        ...validDraft,
        taskType: { value: null, origin: "inferred" },
      }).success,
    ).toBe(false);
  });

  it("rejects unknown provider values in extracted fields", () => {
    expect(
      extractedWorkloadDraftSchema.safeParse({
        ...validDraft,
        providerId: { value: "unknown", origin: "explicit" },
      }).success,
    ).toBe(false);
  });

  it("rejects a mismatched schema version", () => {
    expect(
      extractionResponseSchema.safeParse({
        schemaVersion: "2.0.0",
        lines: [validDraft],
        warnings: [],
      }).success,
    ).toBe(false);
  });
});

describe("extractionRequestSchema", () => {
  it("accepts and trims valid text", () => {
    const result = extractionRequestSchema.safeParse({
      text: "  We run 40k support chats a month.  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.text).toBe("We run 40k support chats a month.");
    }
  });

  it("rejects empty and oversized text", () => {
    expect(extractionRequestSchema.safeParse({ text: "   " }).success).toBe(
      false,
    );
    expect(
      extractionRequestSchema.safeParse({ text: "x".repeat(4_001) }).success,
    ).toBe(false);
  });
});
