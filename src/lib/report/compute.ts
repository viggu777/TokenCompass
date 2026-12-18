import { runCostEngine, type CostEngineResult } from "../engine/costEngine";
import type { WorkloadLine } from "../domain/types";

/**
 * Report computation boundary.
 *
 * Prompt 5/7 run the pure deterministic engine in the browser so the manual
 * journey works end-to-end before persistence exists. Prompt 8 replaces
 * this implementation with POST /api/reports (server-side engine +
 * Supabase snapshot) behind this same function boundary — UI components
 * must not call the engine directly.
 */
export function computeReport(lines: readonly WorkloadLine[]): CostEngineResult {
  return runCostEngine(lines);
}
