import { runCostEngine } from "@/lib/engine/costEngine";
import {
  buildPublicReportSummary,
  generateReportSlug,
  toReportInsertRow,
} from "@/lib/report/buildSummary";
import { getSupabaseConfig, insertReport } from "@/lib/supabase/rest";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/lib/validation/api";
import { reviewedWorkloadSchema } from "@/lib/validation/workload";
import { publicReportSummarySchema } from "@/lib/validation/report";

/**
 * POST /api/reports — validate reviewed workload, run the deterministic
 * engine server-side, persist the PII-free snapshot, return the public URL.
 * The browser is never trusted for calculated totals.
 */
export async function POST(request: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
  }

  const parsed = reviewedWorkloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse(400, "VALIDATION_ERROR", "Invalid workload payload.", [
      ...parsed.error.issues.map((issue) => issue.message),
    ]);
  }

  const config = getSupabaseConfig();
  if (!config) {
    return errorResponse(
      503,
      "INTERNAL_ERROR",
      "Report saving is not configured on this deployment yet.",
    );
  }

  let engineResult;
  try {
    engineResult = runCostEngine(parsed.data.lines);
  } catch (error) {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      error instanceof Error ? error.message : "Calculation failed.",
    );
  }

  const slug = generateReportSlug();
  const summary = buildPublicReportSummary(
    engineResult,
    parsed.data.lines,
    slug,
    new Date().toISOString(),
  );
  const validatedSummary = publicReportSummarySchema.safeParse(summary);
  if (!validatedSummary.success) {
    return errorResponse(
      500,
      "INTERNAL_ERROR",
      "Generated report failed validation and was not saved.",
    );
  }

  try {
    await insertReport(config, toReportInsertRow(validatedSummary.data));
  } catch {
    return errorResponse(
      503,
      "INTERNAL_ERROR",
      "Report saving is temporarily unavailable. Your on-page estimate was still calculated.",
    );
  }

  const body: ApiSuccessResponse<{
    slug: string;
    url: string;
    summary: typeof validatedSummary.data;
    report: typeof engineResult;
  }> = {
    ok: true,
    data: {
      slug,
      url: `/report/${slug}`,
      summary: validatedSummary.data,
      report: engineResult,
    },
  };
  return Response.json(body);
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
