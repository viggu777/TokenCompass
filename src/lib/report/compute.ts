import { runCostEngine, type CostEngineResult } from "../engine/costEngine";
import type { WorkloadLine } from "../domain/types";
import type { ApiResponse } from "../validation/api";

/**
 * Report computation boundary (Prompt 8).
 *
 * Primary path: POST /api/reports — the server validates, runs the same
 * deterministic engine, persists the PII-free snapshot, and returns the
 * full engine result plus the shareable slug.
 * Fallback: if saving is unavailable (local dev without Supabase, network
 * error), run the pure engine in-browser and say so honestly — estimates
 * still work, they just are not saved/shared.
 */
export interface ComputeOutcome {
  result: CostEngineResult;
  slug: string | null;
  reportUrl: string | null;
  notice: string | null;
}

interface CreateReportResponse {
  slug: string;
  url: string;
  report: CostEngineResult;
}

export async function computeReport(
  lines: readonly WorkloadLine[],
): Promise<ComputeOutcome> {
  try {
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines }),
    });
    const payload = (await response.json()) as ApiResponse<CreateReportResponse>;
    if (payload.ok) {
      return {
        result: payload.data.report,
        slug: payload.data.slug,
        reportUrl: payload.data.url,
        notice: null,
      };
    }
  } catch {
    // Fall through to the local estimate below.
  }

  return {
    result: runCostEngine(lines),
    slug: null,
    reportUrl: null,
    notice:
      "Report saving is unavailable right now — showing on-page estimates only. Your numbers are still calculated from the same engine.",
  };
}
