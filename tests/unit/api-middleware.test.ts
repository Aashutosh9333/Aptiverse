import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  createRateLimiter,
  resetRateLimits,
} from "../../apps/api/src/middleware/rate-limit";
import { errorHandler } from "../../apps/api/src/middleware/error-handler";
import {
  ConflictError,
  RateLimitError,
  ValidationError,
  isUniqueViolation,
} from "../../apps/api/src/shared/errors";

// Unit tests for API middleware imported directly from apps/api/src
// (vitest resolves the NodeNext .js specifiers). Env-dependent behaviour
// (env validation) is tested in a subprocess because config/env.ts parses
// process.env at import time.

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

function mockReqRes(overrides: Record<string, unknown> = {}) {
  const headers = new Map<string, string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const req: any = {
    ip: "127.0.0.1",
    path: "/api/v1/test",
    method: "POST",
    requestId: "test-request-id",
    ...overrides,
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res: any = {
    headersSent: false,
    statusCode: 200,
    body: undefined,
    setHeader(name: string, value: string) {
      headers.set(name.toLowerCase(), value);
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return { req, res, headers };
}

describe("createRateLimiter", () => {
  it("allows up to max, then rejects with RateLimitError + headers", () => {
    resetRateLimits();
    let now = 1_000_000;
    const limiter = createRateLimiter({
      name: "unit-test",
      windowMs: 60_000,
      max: 2,
      now: () => now,
    });

    const errors: unknown[] = [];
    for (let i = 0; i < 3; i += 1) {
      const { req, res, headers } = mockReqRes();
      limiter(req, res, (err?: unknown) => errors.push(err ?? null));
      if (i === 2) {
        expect(headers.get("x-ratelimit-limit")).toBe("2");
        expect(headers.get("x-ratelimit-remaining")).toBe("0");
        expect(Number(headers.get("retry-after"))).toBeGreaterThan(0);
      }
    }
    expect(errors[0]).toBeNull();
    expect(errors[1]).toBeNull();
    expect(errors[2]).toBeInstanceOf(RateLimitError);
    expect((errors[2] as RateLimitError).status).toBe(429);
    expect((errors[2] as RateLimitError).code).toBe("RATE_LIMITED");

    // Window slides: after windowMs the same key is allowed again.
    now += 60_001;
    const { req, res } = mockReqRes();
    let slidError: unknown = "unset";
    limiter(req, res, (err?: unknown) => {
      slidError = err ?? null;
    });
    expect(slidError).toBeNull();
  });

  it("keys by user when authenticated, IP otherwise", () => {
    resetRateLimits();
    const limiter = createRateLimiter({
      name: "unit-test-keys",
      windowMs: 60_000,
      max: 1,
    });
    const run = (overrides: Record<string, unknown>) => {
      const { req, res } = mockReqRes(overrides);
      let err: unknown = null;
      limiter(req, res, (e?: unknown) => {
        err = e ?? null;
      });
      return err;
    };
    expect(run({ user: { id: "u1" } })).toBeNull();
    expect(run({ user: { id: "u1" } })).toBeInstanceOf(RateLimitError);
    // Different user and anonymous IP have independent buckets.
    expect(run({ user: { id: "u2" } })).toBeNull();
    expect(run({})).toBeNull();
  });

  it("resetRateLimits clears counters", () => {
    const limiter = createRateLimiter({
      name: "unit-test-reset",
      windowMs: 60_000,
      max: 1,
    });
    const run = () => {
      const { req, res } = mockReqRes();
      let err: unknown = null;
      limiter(req, res, (e?: unknown) => {
        err = e ?? null;
      });
      return err;
    };
    expect(run()).toBeNull();
    expect(run()).toBeInstanceOf(RateLimitError);
    resetRateLimits();
    expect(run()).toBeNull();
  });
});

describe("errorHandler", () => {
  it("serialises typed errors with success/error/requestId + details spread", () => {
    const { req, res } = mockReqRes();
    errorHandler(
      new ConflictError("ALREADY_CLAIMED", "Task already claimed.", {
        submissionId: "SUB-1041",
      }),
      req,
      res,
      () => {},
    );
    expect(res.statusCode).toBe(409);
    expect(res.body).toMatchObject({
      success: false,
      error: "ALREADY_CLAIMED",
      message: "Task already claimed.",
      submissionId: "SUB-1041",
      requestId: "test-request-id",
    });
  });

  it("maps validation errors to 422 and rate limits to 429 + Retry-After", () => {
    const a = mockReqRes();
    errorHandler(new ValidationError("INVALID_NOTE", "Invalid note."), a.req, a.res, () => {});
    expect(a.res.statusCode).toBe(422);
    expect(a.res.body.error).toBe("INVALID_NOTE");

    const b = mockReqRes();
    errorHandler(new RateLimitError(42), b.req, b.res, () => {});
    expect(b.res.statusCode).toBe(429);
    expect(b.res.body.error).toBe("RATE_LIMITED");
    expect(b.res.body.retryAfterSeconds).toBe(42);
    expect(b.headers.get("retry-after")).toBe("42");
  });

  it("maps malformed JSON body-parser errors to 400 INVALID_JSON", () => {
    const { req, res } = mockReqRes();
    const err = Object.assign(new SyntaxError("Unexpected token"), {
      type: "entity.parse.failed",
      body: "{bad",
    });
    errorHandler(err, req, res, () => {});
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("INVALID_JSON");
  });

  it("maps Prisma unique violations to 409 CONFLICT", () => {
    const { req, res } = mockReqRes();
    errorHandler(
      { code: "P2002", meta: { target: ["email"] }, message: "unique" },
      req,
      res,
      () => {},
    );
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toBe("CONFLICT");
    expect(isUniqueViolation({ code: "P2002" })).toBe(true);
    expect(isUniqueViolation({ code: "P2025" })).toBe(false);
    expect(isUniqueViolation(new Error("nope"))).toBe(false);
  });
});

describe("env validation (subprocess)", () => {
  const tsx = path.join(repoRoot, "apps/api/node_modules/.bin/tsx");
  const canRun = existsSync(tsx);

  function importEnv(extraEnv: Record<string, string>): {
    ok: boolean;
    output: string;
  } {
    try {
      const output = execFileSync(
        tsx,
        [
          "-e",
          "import('./src/config/env.ts').then(m => console.log('ENV_OK', m.env.PORT))",
        ],
        {
          cwd: path.join(repoRoot, "apps/api"),
          // Empty DATABASE_URL/secret isolate from any local apps/api/.env
          // (dotenv does not override existing keys; env.ts treats "" as unset).
          env: {
            ...process.env,
            DATABASE_URL: "",
            BETTER_AUTH_SECRET: "",
            ...extraEnv,
          },
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
          timeout: 60_000,
        },
      );
      return { ok: true, output };
    } catch (err) {
      const e = err as { stdout?: string; stderr?: string };
      return {
        ok: false,
        output: `${e.stdout ?? ""}${e.stderr ?? ""}`,
      };
    }
  }

  it.skipIf(!canRun)("accepts a valid environment", () => {
    const { ok, output } = importEnv({ NODE_ENV: "test", PORT: "4021" });
    expect(ok).toBe(true);
    expect(output).toContain("ENV_OK 4021");
  });

  it.skipIf(!canRun)("rejects an invalid PORT naming the variable", () => {
    const { ok, output } = importEnv({ NODE_ENV: "test", PORT: "not-a-port" });
    expect(ok).toBe(false);
    expect(output).toContain("PORT");
  });

  it.skipIf(!canRun)(
    "production requires DATABASE_URL and BETTER_AUTH_SECRET",
    () => {
      const { ok, output } = importEnv({
        NODE_ENV: "production",
        DATABASE_URL: "",
        BETTER_AUTH_SECRET: "",
      });
      expect(ok).toBe(false);
      expect(output).toContain("DATABASE_URL");
      expect(output).toContain("BETTER_AUTH_SECRET");
    },
  );
});
