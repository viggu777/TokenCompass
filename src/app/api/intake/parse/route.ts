import { findCatalogModel } from "@/lib/catalog/models";
import {
  INTAKE_MAX_OUTPUT_TOKENS,
  IntakeError,
  parseWorkloadDescription,
} from "@/lib/intake/groq";
import { hashClientIp } from "@/lib/security/hash";
import {
  getSupabaseConfig,
  rpcCheckRateLimit,
  rpcReconcileLlmBudget,
  rpcReserveLlmBudget,
} from "@/lib/supabase/rest";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/lib/validation/api";
import { extractionRequestSchema } from "@/lib/validation/extraction";
import type { ExtractionResponse } from "@/lib/validation/extraction";

/**
 * POST /api/intake/parse — the ONLY LLM-backed endpoint.
 *
 * Bounds: 4,000-char input (Zod), 12s provider timeout, 4,000-token output
 * cap. Abuse protection uses atomic Supabase RPCs when configured
 * (hashed-IP rate limit + daily budget reservation/reconciliation);
 * in-memory counters are the local-dev fallback only. If the DB path is
 * configured but unavailable, AI intake fails closed with a clear message
 * while manual entry keeps working (ARCHITECTURE.md section 9).
 */
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const rateWindows = new Map<string, { count: number; windowStart: number }>();
const dailyBudget = { day: "", spentUsd: 0 };

function dailyCapUsd(): number {
  const parsed = Number(process.env.LLM_DAILY_BUDGET_USD ?? "5");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

function clientIp(request: Request): string {
  // Trusted proxy (Vercel) assumption; revisit if deployed elsewhere.
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

function checkRateLimitInMemory(key: string): boolean {
  const now = Date.now();
  const entry = rateWindows.get(key);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateWindows.set(key, { count: 1, windowStart: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_LIMIT_MAX;
}

function reserveInMemory(textLength: number): number | null {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyBudget.day !== today) {
    dailyBudget.day = today;
    dailyBudget.spentUsd = 0;
  }
  const reserve = estimateReserveUsd(textLength);
  if (dailyBudget.spentUsd + reserve > dailyCapUsd()) return null;
  dailyBudget.spentUsd += reserve;
  return reserve;
}

function reconcileInMemory(reserve: number, actualCostUsd: number): void {
  dailyBudget.spentUsd = Math.max(0, dailyBudget.spentUsd - reserve + actualCostUsd);
}

function modelRates(): { input: number; output: number } {
  const modelId = process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";
  const catalogModel = findCatalogModel("groq", modelId);
  return {
    input: catalogModel?.inputPer1MUsd ?? 0.17,
    output: catalogModel?.outputPer1MUsd ?? 0.36,
  };
}

function estimateReserveUsd(textLength: number): number {
  const { input, output } = modelRates();
  // ~4 chars/token input bound + max output tokens.
  return ((textLength / 4) * input + INTAKE_MAX_OUTPUT_TOKENS * output) / 1_000_000;
}

function actualCostUsd(promptTokens: number, completionTokens: number): number {
  const { input, output } = modelRates();
  return (promptTokens * input + completionTokens * output) / 1_000_000;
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
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
  }

  const parsed = extractionRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse(400, "VALIDATION_ERROR", "Invalid intake request.", [
      ...parsed.error.issues.map((issue) => issue.message),
    ]);
  }

  const supabase = getSupabaseConfig();
  const reserveUsd = estimateReserveUsd(parsed.data.text.length);
  let budgetRequestId: string | null = null;
  let memoryReserve: number | null = null;

  // --- Rate limit ---
  try {
    let allowed: boolean;
    if (supabase) {
      allowed = await rpcCheckRateLimit(
        supabase,
        hashClientIp(clientIp(request)),
        "intake_parse",
        900,
        RATE_LIMIT_MAX,
      );
    } else {
      allowed = checkRateLimitInMemory(clientIp(request));
    }
    if (!allowed) {
      return errorResponse(
        429,
        "RATE_LIMITED",
        "Too many AI intake requests. Please wait a few minutes or use the manual form below.",
      );
    }
  } catch {
    return errorResponse(
      503,
      "LLM_UNAVAILABLE",
      "AI intake protection is unavailable right now. Manual entry below works without it.",
    );
  }

  // --- Daily budget reservation ---
  try {
    if (supabase) {
      budgetRequestId = crypto.randomUUID();
      const reserved = await rpcReserveLlmBudget(
        supabase,
        budgetRequestId,
        reserveUsd,
        dailyCapUsd(),
      );
      if (!reserved) {
        return errorResponse(
          503,
          "LLM_BUDGET_EXHAUSTED",
          "AI intake is temporarily unavailable because today's usage cap was reached. Manual workload entry below works without it.",
        );
      }
    } else {
      memoryReserve = reserveInMemory(parsed.data.text.length);
      if (memoryReserve === null) {
        return errorResponse(
          503,
          "LLM_BUDGET_EXHAUSTED",
          "AI intake is temporarily unavailable because today's usage cap was reached. Manual workload entry below works without it.",
        );
      }
    }
  } catch {
    return errorResponse(
      503,
      "LLM_UNAVAILABLE",
      "AI intake protection is unavailable right now. Manual entry below works without it.",
    );
  }

  const releaseReserve = async (actualUsd: number) => {
    try {
      if (supabase && budgetRequestId) {
        await rpcReconcileLlmBudget(supabase, budgetRequestId, actualUsd);
      } else if (memoryReserve !== null) {
        reconcileInMemory(memoryReserve, actualUsd);
      }
    } catch {
      // Reconciliation failure must not break the user response; the
      // reservation expires with the daily bucket regardless.
    }
  };

  try {
    const { data, usage } = await parseWorkloadDescription(parsed.data.text);
    await releaseReserve(actualCostUsd(usage.promptTokens, usage.completionTokens));

    const body: ApiSuccessResponse<ExtractionResponse> = { ok: true, data };
    return Response.json(body);
  } catch (error) {
    await releaseReserve(0);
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
