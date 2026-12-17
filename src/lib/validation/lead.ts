import { z } from "zod";
import { LIMITS, SPEND_BANDS } from "../domain/constants";
import { publicSlugSchema } from "./report";

/**
 * Lead payload accepted by POST /api/leads (Prompt 9 wires the endpoint).
 *
 * This data is private: it is stored only in the leads table and must never
 * be copied into a public report snapshot (see report.ts).
 * Email is required; company, role, and spend band are optional.
 * Emails are normalized to lowercase so duplicate detection (Prompt 9) is
 * case-insensitive.
 */
export const leadPayloadSchema = z.strictObject({
  email: z
    .email()
    .max(LIMITS.MAX_EMAIL_CHARS)
    .transform((value) => value.trim().toLowerCase()),
  companyName: z
    .string()
    .trim()
    .min(1)
    .max(LIMITS.MAX_COMPANY_NAME_CHARS)
    .optional(),
  role: z.string().trim().min(1).max(LIMITS.MAX_ROLE_CHARS).optional(),
  monthlySpendBand: z.enum(SPEND_BANDS).optional(),
  reportSlug: publicSlugSchema,
});

export type LeadPayload = z.infer<typeof leadPayloadSchema>;
