/**
 * Domain-level TypeScript types.
 *
 * Enum types derive from the constants. Payload types are inferred from the
 * Zod schemas in src/lib/validation so runtime validation and compile-time
 * types can never drift apart.
 */
import type {
  FIELD_ORIGINS,
  QUALITY_REQUIREMENTS,
  SPEND_BANDS,
  TASK_TYPES,
} from "./constants";

export type TaskType = (typeof TASK_TYPES)[number];
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];
export type FieldOrigin = (typeof FIELD_ORIGINS)[number];
export type SpendBand = (typeof SPEND_BANDS)[number];

/**
 * One LLM-extracted field with its provenance.
 * Invariant: `missing` always carries `value: null` (never a guessed
 * default); `explicit`/`inferred` always carry a non-null value.
 */
export type ExtractedField<T> =
  | { value: T; origin: "explicit" | "inferred" }
  | { value: null; origin: "missing" };

export type {
  ReviewedWorkload,
  WorkloadLine,
} from "../validation/workload";
export type {
  ExtractedWorkloadDraft,
  ExtractionRequest,
  ExtractionResponse,
} from "../validation/extraction";
export type {
  PublicReportLine,
  PublicReportSummary,
} from "../validation/report";
export type { LeadPayload } from "../validation/lead";
export type {
  ApiError,
  ApiErrorCode,
  ApiErrorResponse,
  ApiResponse,
  ApiSuccessResponse,
} from "../validation/api";
