import { getReportBySlug, getSupabaseConfig } from "@/lib/supabase/rest";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/lib/validation/api";
import {
  publicSlugSchema,
  type PublicReportSummary,
} from "@/lib/validation/report";

/**
 * GET /api/reports/[slug] — returns ONLY the public snapshot.
 * Lead data is never selected here (see supabase/migrations).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;

  if (!publicSlugSchema.safeParse(slug).success) {
    return errorResponse(404, "REPORT_NOT_FOUND", "Report not found.");
  }

  const config = getSupabaseConfig();
  if (!config) {
    return errorResponse(
      503,
      "INTERNAL_ERROR",
      "Report storage is not configured on this deployment yet.",
    );
  }

  try {
    const stored = await getReportBySlug(config, slug);
    if (!stored) {
      return errorResponse(404, "REPORT_NOT_FOUND", "Report not found.");
    }
    const body: ApiSuccessResponse<{ summary: PublicReportSummary }> = {
      ok: true,
      data: { summary: stored.snapshot },
    };
    return Response.json(body);
  } catch {
    return errorResponse(
      503,
      "INTERNAL_ERROR",
      "Report lookup is temporarily unavailable.",
    );
  }
}

function errorResponse(
  status: number,
  code: ApiErrorResponse["error"]["code"],
  message: string,
): Response {
  const body: ApiErrorResponse = { ok: false, error: { code, message } };
  return Response.json(body, { status });
}
