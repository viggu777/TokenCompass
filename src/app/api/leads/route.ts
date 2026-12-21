import { hashClientIp } from "@/lib/security/hash";
import {
  findLead,
  getReportBySlug,
  getSupabaseConfig,
  insertLead,
  rpcCheckRateLimit,
} from "@/lib/supabase/rest";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/lib/validation/api";
import { leadPayloadSchema } from "@/lib/validation/lead";

/**
 * POST /api/leads — save a post-result lead and email the report link.
 *
 * Order matters: validate → rate-limit (3/IP/hour, hashed IP, atomic RPC)
 * → report must exist → de-duplicate (report+email) → insert → send email.
 * Email failure never deletes the lead or the report; it is reported
 * separately as emailDelivered:false.
 */
export async function POST(request: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
  }

  const parsed = leadPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse(400, "VALIDATION_ERROR", "Invalid lead payload.", [
      ...parsed.error.issues.map((issue) => issue.message),
    ]);
  }
  const lead = parsed.data;

  const config = getSupabaseConfig();
  if (!config) {
    return errorResponse(
      503,
      "INTERNAL_ERROR",
      "Lead capture is not configured on this deployment yet.",
    );
  }

  try {
    const ipHash = hashClientIp(clientIp(request));
    const allowed = await rpcCheckRateLimit(config, ipHash, "leads", 3600, 3);
    if (!allowed) {
      return errorResponse(
        429,
        "RATE_LIMITED",
        "Too many signups from this network. Please try again later — your report link stays available above.",
      );
    }
  } catch {
    return errorResponse(
      503,
      "INTERNAL_ERROR",
      "Signup is temporarily unavailable. Your report remains available at its link.",
    );
  }

  try {
    const report = await getReportBySlug(config, lead.reportSlug);
    if (!report) {
      return errorResponse(404, "REPORT_NOT_FOUND", "That report no longer exists.");
    }

    const duplicate = await findLead(config, report.id, lead.email);
    if (duplicate) {
      return successResponse({
        saved: true,
        duplicate: true,
        emailDelivered: false,
      });
    }

    await insertLead(config, {
      reportId: report.id,
      email: lead.email,
      companyName: lead.companyName,
      role: lead.role,
      monthlySpendBand: lead.monthlySpendBand,
    });

    // Email links must use the deployed origin: ignore a localhost
    // NEXT_PUBLIC_APP_URL when the request itself came from a deployed
    // host (a common misconfiguration when copying local env values).
    const requestOrigin = new URL(request.url).origin;
    const envAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    let appUrl = requestOrigin;
    if (envAppUrl) {
      try {
        const parsed = new URL(envAppUrl);
        const isLocal = ["localhost", "127.0.0.1"].includes(parsed.hostname);
        if (!isLocal) appUrl = parsed.origin;
      } catch {
        appUrl = requestOrigin;
      }
    }
    const emailDelivered = await sendReportEmail(
      lead.email,
      `${appUrl.replace(/\/$/, "")}/report/${lead.reportSlug}`,
    );

    return successResponse({ saved: true, duplicate: false, emailDelivered });
  } catch {
    return errorResponse(
      503,
      "INTERNAL_ERROR",
      "Signup could not be saved right now. Your report link still works.",
    );
  }
}

function clientIp(request: Request): string {
  // Trusted proxy (Vercel) assumption documented in Prompt 9/ARCHITECTURE.
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

async function sendReportEmail(email: string, reportUrl: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from =
    process.env.RESEND_FROM_EMAIL ?? "TokenCompass <onboarding@resend.dev>";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: "Your TokenCompass savings report",
        html: `<p>Here is your TokenCompass LLM cost report:</p><p><a href="${reportUrl}">${reportUrl}</a></p><p>Estimates based on your inputs and published provider pricing — validate with your own evals before switching models.</p>`,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

interface LeadResponseData {
  saved: boolean;
  duplicate: boolean;
  emailDelivered: boolean;
}

function successResponse(data: LeadResponseData): Response {
  const body: ApiSuccessResponse<LeadResponseData> = { ok: true, data };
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
