import { createHmac } from "node:crypto";

/**
 * HMAC-SHA256 of a client IP for rate-limit/budget counters.
 * Raw IPs are never stored or logged; only this digest (keyed by the
 * server-only HMAC_SECRET) reaches the database.
 * Throws when the secret is missing so callers can fail closed.
 */
export function hashClientIp(ip: string): string {
  const secret = process.env.HMAC_SECRET;
  if (!secret) {
    throw new Error("HMAC_SECRET is not configured.");
  }
  return createHmac("sha256", secret).update(ip).digest("hex");
}
