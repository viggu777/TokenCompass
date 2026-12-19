import { afterEach, describe, expect, it } from "vitest";
import { hashClientIp } from "./hash";

const originalSecret = process.env.HMAC_SECRET;

afterEach(() => {
  if (originalSecret === undefined) {
    delete process.env.HMAC_SECRET;
  } else {
    process.env.HMAC_SECRET = originalSecret;
  }
});

describe("hashClientIp", () => {
  it("is deterministic for the same IP and secret, and hides the raw IP", () => {
    process.env.HMAC_SECRET = "test-secret-a";
    const first = hashClientIp("203.0.113.7");
    const second = hashClientIp("203.0.113.7");
    expect(first).toBe(second);
    expect(first).not.toContain("203.0.113.7");
    expect(first).toHaveLength(64);
  });

  it("changes when the secret changes", () => {
    process.env.HMAC_SECRET = "test-secret-a";
    const a = hashClientIp("203.0.113.7");
    process.env.HMAC_SECRET = "test-secret-b";
    const b = hashClientIp("203.0.113.7");
    expect(a).not.toBe(b);
  });

  it("differs for different IPs under the same secret", () => {
    process.env.HMAC_SECRET = "test-secret-a";
    expect(hashClientIp("203.0.113.7")).not.toBe(hashClientIp("203.0.113.8"));
  });

  it("fails closed when HMAC_SECRET is missing", () => {
    delete process.env.HMAC_SECRET;
    expect(() => hashClientIp("203.0.113.7")).toThrow(/HMAC_SECRET/);
  });
});
