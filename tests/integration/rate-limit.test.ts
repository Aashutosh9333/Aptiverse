import { describe, expect, it } from "vitest";
import { Client, RATE_LIMIT_API_BASE, uniqueEmail } from "./helpers";

// Rate-limit contract against the dedicated instance on :4022
// (RATE_LIMIT_AUTH_MAX=3 per 60s window, see global-setup.ts).
// Sign-in attempts for a nonexistent user are the cheapest sensitive
// auth calls: no account or hashing of a real credential is required
// for the limiter to count them (limiter runs before the auth handler).

describe("auth rate limiting", () => {
  it("4th sign-in attempt in the window is 429 RATE_LIMITED", async () => {
    const client = new Client(RATE_LIMIT_API_BASE);
    const email = uniqueEmail("ratelimit");

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const res = await client.post("/api/auth/sign-in/email", {
        email,
        password: "wrong-password-123",
      });
      expect(res.status, `attempt ${attempt}`).not.toBe(429);
      expect(res.headers.get("x-ratelimit-limit")).toBe("3");
    }

    const limited = await client.post("/api/auth/sign-in/email", {
      email,
      password: "wrong-password-123",
    });
    expect(limited.status).toBe(429);
    expect(limited.body.success).toBe(false);
    expect(limited.body.error).toBe("RATE_LIMITED");
    expect(typeof limited.body.requestId).toBe("string");
    expect(limited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(limited.headers.get("x-ratelimit-remaining")).toBe("0");
  });

  it("health stays exempt on the rate-limited instance", async () => {
    const client = new Client(RATE_LIMIT_API_BASE);
    const res = await client.get("/api/v1/health");
    expect(res.status).toBe(200);
  });
});
