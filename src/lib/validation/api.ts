import { z } from "zod";
import { API_ERROR_CODES, LIMITS } from "../domain/constants";

/**
 * Predictable API response envelopes (ARCHITECTURE.md section 10).
 *
 * Success: { ok: true, data }
 * Failure: { ok: false, error: { code, message, details? } }
 *
 * Error messages are user-safe: never include stack traces, provider error
 * bodies, or secrets.
 */

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const apiErrorObjectSchema = z.strictObject({
  code: z.enum(API_ERROR_CODES),
  message: z.string().trim().min(1).max(LIMITS.MAX_ERROR_CHARS),
  details: z
    .array(z.string().trim().min(1).max(LIMITS.MAX_ERROR_CHARS))
    .max(20)
    .optional(),
});

export type ApiError = z.infer<typeof apiErrorObjectSchema>;

export const apiErrorResponseSchema = z.strictObject({
  ok: z.literal(false),
  error: apiErrorObjectSchema,
});

export type ApiSuccessResponse<T> = { ok: true; data: T };
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/** Runtime validator for a success envelope carrying `dataSchema`. */
export function apiSuccessSchema<T extends z.ZodType>(dataSchema: T) {
  return z.strictObject({
    ok: z.literal(true),
    data: dataSchema,
  });
}
