/**
 * Server-only Groq workload-extraction service (Prompt 6).
 *
 * Only import from server code (route handlers). The LLM's ONLY job is
 * extracting workload facts from plain English. It never calculates
 * prices, ranks models, or invents missing values: every field returns
 * provenance (explicit / inferred / missing) and the output is validated
 * with Zod plus a catalog consistency check. Any failure throws
 * IntakeError so the caller can fall back to manual entry.
 */
import { findCatalogModel } from "../catalog/models";
import { EXTRACTION_SCHEMA_VERSION } from "../domain/constants";
import type { ApiErrorCode } from "../domain/types";
import {
  extractionResponseSchema,
  type ExtractionResponse,
} from "../validation/extraction";

export const INTAKE_SYSTEM_PROMPT = `You extract LLM workload facts from a user's plain-English description for a cost-estimation form. Output ONLY structured data matching the schema. Rules:
- Extract facts only. Never estimate prices, costs, savings, model quality, or rankings, and never recommend a replacement model.
- For every field set origin to "explicit" when the user directly stated the value, "inferred" when it is strongly implied by the description (for example a named task type), and "missing" with a null value when the description does not support a value. Never guess missing numbers: if the user gives no token counts, average input/output tokens must be missing, not invented.
- providerId must be one of: openai, anthropic, google-gemini, mistral, deepseek, groq. Use groq for hosted open-weight models served by Groq such as Llama or GPT-OSS.
- modelId must be the exact provider API model ID only when the user named a specific model; otherwise missing.
- taskType must be one of: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step.
- qualityRequirement must be one of: must_stay_frontier, good_enough, cheapest_that_works.
- repeatedPrefixShare and batchEligibleShare are fractions between 0 and 1; only set them when the description supports them (for example "long shared system prompt" supports inferred repeatedPrefixShare, "nightly job" supports inferred batchEligibleShare). An inferred or explicit field must always carry a non-null value: if you cannot state a number, use missing with null instead of inferred with null.
- Split genuinely different workloads into separate lines only when the description clearly describes them as separate workloads. When in doubt, use one line and add a warning.
- Add warnings for ambiguity, missing required facts, or values the user must confirm.`;

function wrapped(properties: Record<string, unknown>) {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      value: properties,
      origin: {
        type: "string",
        enum: ["explicit", "inferred", "missing"],
      },
    },
    required: ["value", "origin"],
  };
}

const numberValue = { type: ["number", "null"] };
const stringValue = { type: ["string", "null"] };

export const EXTRACTION_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    schemaVersion: { type: "string", enum: [EXTRACTION_SCHEMA_VERSION] },
    lines: {
      type: "array",
      minItems: 1,
      maxItems: 10,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          providerId: wrapped({
            type: ["string", "null"],
            enum: ["openai", "anthropic", "google-gemini", "mistral", "deepseek", "groq", null],
          }),
          modelId: wrapped(stringValue),
          requestsPerMonth: wrapped(numberValue),
          averageInputTokens: wrapped(numberValue),
          averageOutputTokens: wrapped(numberValue),
          taskType: wrapped({
            type: ["string", "null"],
            enum: ["chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multi_step", null],
          }),
          qualityRequirement: wrapped({
            type: ["string", "null"],
            enum: ["must_stay_frontier", "good_enough", "cheapest_that_works", null],
          }),
          repeatedPrefixShare: wrapped(numberValue),
          batchEligibleShare: wrapped(numberValue),
        },
        required: [
          "providerId",
          "modelId",
          "requestsPerMonth",
          "averageInputTokens",
          "averageOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchEligibleShare",
        ],
      },
    },
    warnings: { type: "array", items: { type: "string" }, maxItems: 20 },
  },
  required: ["schemaVersion", "lines", "warnings"],
} as const;

export class IntakeError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "IntakeError";
    this.code = code;
  }
}

export interface IntakeUsage {
  promptTokens: number;
  completionTokens: number;
}

export interface ParseIntakeDeps {
  apiKey?: string | null;
  model?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";
export const DEFAULT_INTAKE_TIMEOUT_MS = 12_000;
export const DEFAULT_INTAKE_MODEL = "openai/gpt-oss-20b";
/**
 * Output ceiling. gpt-oss is a reasoning model: its internal reasoning
 * tokens count against this cap, and at 1,200 the provider intermittently
 * returned HTTP 400 (json_validate_failed) with an empty generation.
 * 4,000 worst-case output tokens cost ~$0.0014 at catalog rates, still
 * bounded by the $5/day budget reservation in the intake route.
 */
export const INTAKE_MAX_OUTPUT_TOKENS = 4_000;

const EXTRACTION_FIELD_NAMES = [
  "providerId",
  "modelId",
  "requestsPerMonth",
  "averageInputTokens",
  "averageOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchEligibleShare",
] as const;

/**
 * Repair provenance mismatches the strict JSON schema cannot express:
 * models sometimes return { value: null, origin: "inferred" } (qualitative
 * inference, no number) or { value: <v>, origin: "missing" }. Zod's
 * discriminated union forbids both. Normalizing null+inferred to missing
 * and valued+missing to inferred preserves the anti-fabrication invariant
 * (no numbers are invented; valued fields stay visibly inferred for the
 * user to review) while making valid extractions pass validation.
 */
export function normalizeExtraction(payload: unknown): unknown {
  if (typeof payload !== "object" || payload === null) return payload;
  const lines = (payload as { lines?: unknown }).lines;
  if (!Array.isArray(lines)) return payload;
  const normalizedLines = lines.map((line) => {
    if (typeof line !== "object" || line === null) return line;
    const record = { ...(line as Record<string, unknown>) };
    for (const field of EXTRACTION_FIELD_NAMES) {
      const raw = record[field];
      if (typeof raw !== "object" || raw === null) continue;
      const { value, origin } = raw as { value?: unknown; origin?: unknown };
      if (value === null && origin !== "missing") {
        record[field] = { value: null, origin: "missing" };
      } else if (value !== undefined && value !== null && origin === "missing") {
        record[field] = { value, origin: "inferred" };
      }
    }
    return record;
  });
  return { ...(payload as Record<string, unknown>), lines: normalizedLines };
}

function unavailable(message: string): IntakeError {
  return new IntakeError("LLM_UNAVAILABLE", message);
}

/**
 * Call Groq with strict JSON-schema output, validate the result, and
 * return the extraction draft plus token usage for budget accounting.
 * Retries exactly once when the provider itself rejects the generation
 * with HTTP 400 (observed intermittently with reasoning models whose
 * empty/invalid generation fails provider-side JSON validation); every
 * other failure fails closed to manual entry with no retry.
 */
export async function parseWorkloadDescription(
  text: string,
  deps: ParseIntakeDeps = {},
): Promise<{ data: ExtractionResponse; usage: IntakeUsage }> {
  const apiKey = deps.apiKey ?? process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw unavailable(
      "AI intake is not configured on this deployment. Manual workload entry below works without it.",
    );
  }
  const model = deps.model ?? process.env.GROQ_MODEL ?? DEFAULT_INTAKE_MODEL;
  const fetchFn = deps.fetchFn ?? fetch;
  const timeoutMs = deps.timeoutMs ?? DEFAULT_INTAKE_TIMEOUT_MS;

  const requestBody = JSON.stringify({
    model,
    messages: [
      { role: "system", content: INTAKE_SYSTEM_PROMPT },
      {
        role: "user",
        content: `Extract workload lines from this description:\n\n${text}`,
      },
    ],
    temperature: 0,
    max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "workload_extraction",
        strict: true,
        schema: EXTRACTION_JSON_SCHEMA,
      },
    },
  });

  let response: Response;
  for (let attempt = 0; ; attempt++) {
    try {
      response = await fetchFn(GROQ_CHAT_COMPLETIONS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: requestBody,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw unavailable(
          "AI intake timed out. Please check the values manually below, or try again.",
        );
      }
      throw unavailable(
        "AI intake could not reach the extraction service. Manual entry below is unaffected.",
      );
    }
    // One retry only for provider-side generation rejection (HTTP 400);
    // auth/rate/model errors (401/404/429/5xx) fail closed immediately.
    if (response.ok || response.status !== 400 || attempt >= 1) break;
  }

  if (!response.ok) {
    throw unavailable(
      `AI intake failed (provider HTTP ${response.status}). Manual entry below is unaffected.`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw unavailable("AI intake returned an unreadable response.");
  }

  const content = extractContent(payload);
  if (content === null) {
    throw unavailable("AI intake returned no structured output.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(content);
  } catch {
    throw unavailable(
      "AI intake returned invalid structured output. Manual entry below is unaffected.",
    );
  }

  const validated = extractionResponseSchema.safeParse(
    normalizeExtraction(parsedJson),
  );
  if (!validated.success) {
    throw unavailable(
      "AI intake output failed validation. Manual entry below is unaffected.",
    );
  }

  assertCatalogConsistency(validated.data);

  return { data: validated.data, usage: extractUsage(payload) };
}

function extractContent(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const message = (choices[0] as { message?: unknown }).message;
  if (typeof message !== "object" || message === null) return null;
  const content = (message as { content?: unknown }).content;
  return typeof content === "string" && content.length > 0 ? content : null;
}

function extractUsage(payload: unknown): IntakeUsage {
  const fallback = { promptTokens: 0, completionTokens: 0 };
  if (typeof payload !== "object" || payload === null) return fallback;
  const usage = (payload as { usage?: unknown }).usage;
  if (typeof usage !== "object" || usage === null) return fallback;
  const prompt = (usage as { prompt_tokens?: unknown }).prompt_tokens;
  const completion = (usage as { completion_tokens?: unknown }).completion_tokens;
  return {
    promptTokens: typeof prompt === "number" ? prompt : 0,
    completionTokens: typeof completion === "number" ? completion : 0,
  };
}

/**
 * Semantic check beyond Zod shape: when both provider and model were
 * extracted with values, the pair must exist in the checked catalog.
 * Unknown pairs fall back to manual entry instead of being trusted.
 */
function assertCatalogConsistency(data: ExtractionResponse): void {
  for (const line of data.lines) {
    const provider = line.providerId.value;
    const modelId = line.modelId.value;
    if (provider !== null && modelId !== null) {
      if (!findCatalogModel(provider, modelId)) {
        throw unavailable(
          `AI intake returned model "${modelId}" for provider "${provider}", which is not in the verified catalog. Please confirm manually below.`,
        );
      }
    }
  }
}
