import { describe, expect, it, vi } from "vitest";
import { EXTRACTION_SCHEMA_VERSION } from "../domain/constants";
import { IntakeError, parseWorkloadDescription } from "./groq";

function groqResponse(content: unknown, usage = { prompt_tokens: 120, completion_tokens: 80 }) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }],
      usage,
    }),
  } as unknown as Response;
}

const validExtraction = {
  schemaVersion: EXTRACTION_SCHEMA_VERSION,
  lines: [
    {
      providerId: { value: "openai", origin: "explicit" },
      modelId: { value: "gpt-6-luna", origin: "inferred" },
      requestsPerMonth: { value: 40_000, origin: "explicit" },
      averageInputTokens: { value: null, origin: "missing" },
      averageOutputTokens: { value: null, origin: "missing" },
      taskType: { value: "chat", origin: "inferred" },
      qualityRequirement: { value: null, origin: "missing" },
      repeatedPrefixShare: { value: null, origin: "missing" },
      batchEligibleShare: { value: null, origin: "missing" },
    },
  ],
  warnings: ["Token counts were not stated and must be confirmed."],
};

describe("parseWorkloadDescription", () => {
  it("accepts valid structured output and preserves provenance + missing tokens", async () => {
    const fetchFn = vi.fn(async () => groqResponse(validExtraction));
    const result = await parseWorkloadDescription("40k chats a month", {
      apiKey: "test-key",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    const [line] = result.data.lines;
    expect(line.providerId).toEqual({ value: "openai", origin: "explicit" });
    expect(line.requestsPerMonth).toEqual({ value: 40_000, origin: "explicit" });
    expect(line.averageInputTokens).toEqual({ value: null, origin: "missing" });
    expect(result.usage).toEqual({ promptTokens: 120, completionTokens: 80 });
  });

  it("fails closed (manual fallback) when no API key is configured", async () => {
    await expect(
      parseWorkloadDescription("anything", { apiKey: "" }),
    ).rejects.toMatchObject({ code: "LLM_UNAVAILABLE" });
  });

  it("rejects malformed JSON content", async () => {
    const fetchFn = vi.fn(async () => groqResponse("this is not json"));
    await expect(
      parseWorkloadDescription("anything", {
        apiKey: "test-key",
        fetchFn: fetchFn as unknown as typeof fetch,
      }),
    ).rejects.toBeInstanceOf(IntakeError);
  });

  it("rejects schema-invalid output (unknown provider)", async () => {
    const invalid = {
      ...validExtraction,
      lines: [
        {
          ...validExtraction.lines[0],
          providerId: { value: "unknown-provider", origin: "explicit" },
        },
      ],
    };
    const fetchFn = vi.fn(async () => groqResponse(invalid));
    await expect(
      parseWorkloadDescription("anything", {
        apiKey: "test-key",
        fetchFn: fetchFn as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: "LLM_UNAVAILABLE" });
  });

  it("rejects provider/model pairs outside the verified catalog", async () => {
    const invalidPair = {
      ...validExtraction,
      lines: [
        {
          ...validExtraction.lines[0],
          modelId: { value: "not-a-real-model", origin: "explicit" },
        },
      ],
    };
    const fetchFn = vi.fn(async () => groqResponse(invalidPair));
    await expect(
      parseWorkloadDescription("anything", {
        apiKey: "test-key",
        fetchFn: fetchFn as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: "LLM_UNAVAILABLE" });
  });

  it("normalizes inferred-with-null to missing and missing-with-value to inferred", async () => {
    const mismatched = {
      ...validExtraction,
      lines: [
        {
          ...validExtraction.lines[0],
          repeatedPrefixShare: { value: null, origin: "inferred" },
          qualityRequirement: { value: "good_enough", origin: "missing" },
        },
      ],
    };
    const fetchFn = vi.fn(async () => groqResponse(mismatched));
    const result = await parseWorkloadDescription("40k chats a month", {
      apiKey: "test-key",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    expect(result.data.lines[0]?.repeatedPrefixShare).toEqual({
      value: null,
      origin: "missing",
    });
    expect(result.data.lines[0]?.qualityRequirement).toEqual({
      value: "good_enough",
      origin: "inferred",
    });
  });

  it("retries exactly once when the provider rejects generation with HTTP 400", async () => {
    const rejected = {
      ok: false,
      status: 400,
      json: async () => ({ error: { code: "json_validate_failed" } }),
    } as unknown as Response;
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(rejected)
      .mockResolvedValueOnce(groqResponse(validExtraction));
    const result = await parseWorkloadDescription("40k chats a month", {
      apiKey: "test-key",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(result.data.lines[0]?.requestsPerMonth.value).toBe(40_000);
  });

  it("fails closed when the provider keeps returning HTTP 400 after the retry", async () => {
    const fetchFn = vi.fn(async () =>
      ({
        ok: false,
        status: 400,
        json: async () => ({ error: { code: "json_validate_failed" } }),
      }) as unknown as Response,
    );
    await expect(
      parseWorkloadDescription("anything", {
        apiKey: "test-key",
        fetchFn: fetchFn as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: "LLM_UNAVAILABLE" });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("maps provider network failures and timeouts to a safe fallback error", async () => {
    const networkFail = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(
      parseWorkloadDescription("anything", {
        apiKey: "test-key",
        fetchFn: networkFail as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: "LLM_UNAVAILABLE" });

    const timeoutErr = new Error("timed out");
    timeoutErr.name = "TimeoutError";
    const timeoutFail = vi.fn(async () => {
      throw timeoutErr;
    });
    await expect(
      parseWorkloadDescription("anything", {
        apiKey: "test-key",
        fetchFn: timeoutFail as unknown as typeof fetch,
      }),
    ).rejects.toThrow(/timed out/i);
  });
});
