import { findCatalogModel } from "@/lib/catalog/models";
import { IntakeError, parseWorkloadDescription } from "@/lib/intake/groq";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/lib/validation/api";
import { extractionRequestSchema } from "@/lib/validation/extraction";
import type { ExtractionResponse } from "@/lib/validation/extraction";

/**
 * POST /api/intake/parse — the ONLY LLM-backed endpoint.
 *
 * Bounds: 4,000-char input (Zod), 12s provider timeout, 1,200-token output
 * cap, per-IP in-memory rate limit, and a daily spend reservation against
 * LLM_DAILY_BUDGET_USD (default $5). The in-memory counters are a
 * single-instance safeguard for now; Prompt 9 replaces them with atomic
 * Supabase reservations (documented TODO there). Every failure returns a
 * predictable error envelope so the client can fall back to manual entry.
 */
// No route segment config: POST handlers are never statically cached, and
// Next 16 cacheComponents rejects both `dynamic` and `runtime` exports here
// (the default Node.js runtime is used).

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const rateWindows = new Map<string, { count: number; windowStart: number }>();

const dailyBudget = { day: "", spentUsd: 0 };

function dailyCapUsd(): number {
  const parsed = Number(process.env.LLM_DAILY_BUDGET_USD ?? "5");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

function clientKey(request: Request): string {
  // NOTE (Prompt 9): forwarded headers are only trustworthy behind the
  // deployment proxy (Vercel). The atomic DB replacement will revisit this.
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateWindows.get(key);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateWindows.set(key, { count: 1, windowStart: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_LIMIT_MAX;
}

function reserveBudget(textLength: number): number | null {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyBudget.day !== today) {
    dailyBudget.day = today;
    dailyBudget.spentUsd = 0;
  }
  const modelId = process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";
  const catalogModel = findCatalogModel("groq", modelId);
  const inputRate = catalogModel?.inputPer1MUsd ?? 0.17;
  const outputRate = catalogModel?.outputPer1MUsd ?? 0.36;
  // Conservative reserve: ~4 chars/token input bound + max output tokens.
  const reserve =
    ((textLength / 4) * inputRate + 1_200 * outputRate) / 1_000_000;
  if (dailyBudget.spentUsd + reserve > dailyCapUsd()) {
    return null;
  }
  dailyBudget.spentUsd += reserve;
  return reserve;
}

function reconcileBudget(reserve: number, actualCostUsd: number): void {
  dailyBudget.spentUsd = Math.max(
    0,
    dailyBudget.spentUsd - reserve + actualCostUsd,
  );
}

function errorResponse(
  status: number,
  code: ApiErrorResponse["error"]["code"],
  message: string,
  details?: string[],
): Response {
  const body: ApiErrorResponse = {
    ok: false,
    error: { code, message, ...(details ? { details } : {}) },
  };
  return Response.json(body, { status });
}

export async function POST(request: Request): Promise<Response> {
  if (!checkRateLimit(clientKey(request))) {
    return errorResponse(
      429,
      "RATE_LIMITED",
      "Too many AI intake requests. Please wait a few minutes or use the manual form below.",
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      "Request body must be valid JSON.",
    );
  }

  const parsed = extractionRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse(400, "VALIDATION_ERROR", "Invalid intake request.", [
      ...parsed.error.issues.map((issue) => issue.message),
    ]);
  }

  const reserve = reserveBudget(parsed.data.text.length);
  if (reserve === null) {
    return errorResponse(
      503,
      "LLM_BUDGET_EXHAUSTED",
      "AI intake is temporarily unavailable because today's usage cap was reached. Manual workload entry below works without it.",
    );
  }

  try {
    const { data, usage } = await parseWorkloadDescription(parsed.data.text);
    const modelId = process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";
    const catalogModel = findCatalogModel("groq", modelId);
    const actualCostUsd =
      ((usage.promptTokens * (catalogModel?.inputPer1MUsd ?? 0.17)) +
        usage.completionTokens * (catalogModel?.outputPer1MUsd ?? 0.36)) /
      1_000_000;
    reconcileBudget(reserve, actualCostUsd);

    const body: ApiSuccessResponse<ExtractionResponse> = {
      ok: true,
      data,
    };
    return Response.json(body);
  } catch (error) {
    reconcileBudget(reserve, 0);
    if (error instanceof IntakeError) {
      const status = error.code === "VALIDATION_ERROR" ? 400 : 503;
      return errorResponse(status, error.code, error.message);
    }
    return errorResponse(
      503,
      "LLM_UNAVAILABLE",
      "AI intake failed unexpectedly. Manual entry below is unaffected.",
    );
  }
}
