import "dotenv/config";
import { z } from "zod";

// Central, Zod-validated environment configuration (B00 slice A).
//
// Rules:
// - Fail fast on invalid configuration with a clear message that lists the
//   offending variable names only — never secret values.
// - In development/test the API must still boot without DATABASE_URL /
//   BETTER_AUTH_SECRET (health endpoint works, auth returns 503), matching
//   pre-B00 behaviour. In production both are mandatory.
// - Optional provider credentials (Google/GitHub/Resend) are both-or-none.

const DEV_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:3100",
  "http://localhost:3105",
] as const;

const boolFromString = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

const csvUrls = z
  .string()
  .transform((v) =>
    v
      .split(",")
      .map((s) => s.trim().replace(/\/$/, ""))
      .filter(Boolean),
  )
  .pipe(z.array(z.string().url()));

const origin = z
  .string()
  .url()
  .transform((v) => v.replace(/\/$/, ""));

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),

    DATABASE_URL: z
      .string()
      .refine(
        (v) => v.startsWith("postgresql://") || v.startsWith("postgres://"),
        "must be a postgresql:// connection string",
      )
      .optional(),

    BETTER_AUTH_SECRET: z
      .string()
      .min(16, "must be at least 16 characters (use 32+ random characters)")
      .optional(),
    BETTER_AUTH_URL: origin.default("http://localhost:3000"),
    WEB_ORIGIN: origin.default("http://localhost:3000"),
    TRUSTED_ORIGINS: csvUrls.default([]),
    API_ORIGIN: origin.optional(),

    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
    DEMO_MODE: boolFromString.default(false),
    // "false" | "true" | hop count | comma-separated proxy IPs/subnets.
    TRUST_PROXY: z.string().default("false"),

    RATE_LIMIT_ENABLED: boolFromString.default(true),
    RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .default(60_000),
    RATE_LIMIT_GENERAL_MAX: z.coerce.number().int().min(1).default(300),
    RATE_LIMIT_AUTH_WINDOW_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .default(15 * 60_000),
    RATE_LIMIT_AUTH_MAX: z.coerce.number().int().min(1).default(20),
    RATE_LIMIT_SENSITIVE_MAX: z.coerce.number().int().min(1).default(60),
    RATE_LIMIT_SEARCH_MAX: z.coerce.number().int().min(1).default(120),
    // B07 messaging: message sends/edits per minute per user (REST and
    // socket share the service; socket has its own per-socket buckets).
    RATE_LIMIT_MESSAGE_MAX: z.coerce.number().int().min(1).default(60),
    RATE_LIMIT_ATTACHMENT_MAX: z.coerce.number().int().min(1).default(20),
    // B07 attachment byte cap (images also obey MEDIA_MAX_BYTES).
    MESSAGING_ATTACHMENT_MAX_BYTES: z.coerce
      .number()
      .int()
      .min(10_000)
      .max(25_000_000)
      .default(10_000_000),

    // B04 media storage. Dev default is a local directory (see
    // modules/portfolio/media.ts); production must set an explicit
    // persistent path or front the adapter with object storage.
    MEDIA_STORAGE_DIR: z.string().min(1).optional(),
    MEDIA_MAX_BYTES: z.coerce
      .number()
      .int()
      .min(10_000)
      .max(10_000_000)
      .default(2_000_000),

    // B08 data export private storage (defaults under MEDIA_STORAGE_DIR
    // sibling "exports" in dev; production must be persistent/private).
    EXPORT_STORAGE_DIR: z.string().min(1).optional(),
    DATA_EXPORT_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(72),
    ACCOUNT_DELETION_GRACE_DAYS: z.coerce.number().int().min(1).max(90).default(14),

    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    GITHUB_CLIENT_ID: z.string().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().min(1).optional(),

    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(3).optional(),

    // B13 research providers (all optional; unset = public/unauthenticated
    // pool where the provider allows it, honest 503/429 surfacing where
    // not). CROSSREF_MAILTO joins the Crossref polite pool.
    // OPENALEX_API_KEY is the current OpenAlex access route (free key,
    // daily budget; the legacy mailto polite pool was retired Feb 2026 —
    // OPENALEX_MAILTO is accepted for operator continuity but OpenAlex
    // ignores it). SEMANTIC_SCHOLAR_API_KEY raises S2 to its dedicated
    // 1 req/s pool. Keys are server-only, never serialized.
    CROSSREF_MAILTO: z.string().email().optional(),
    OPENALEX_API_KEY: z.string().min(1).optional(),
    OPENALEX_MAILTO: z.string().email().optional(),
    SEMANTIC_SCHOLAR_API_KEY: z.string().min(1).optional(),
    // Provider base-URL overrides: mirrors / deterministic test fixtures
    // only. Defaults are the official public APIs; the server never
    // fetches user-supplied URLs (no SSRF surface).
    CROSSREF_API_BASE_URL: origin.optional(),
    OPENALEX_API_BASE_URL: origin.optional(),
    ARXIV_API_BASE_URL: origin.optional(),
    SEMANTIC_SCHOLAR_API_BASE_URL: origin.optional(),
    RESEARCH_PROVIDER_TIMEOUT_MS: z.coerce
      .number().int().min(1000).max(60_000).default(10_000),
    // Owner-private PDF upload cap (bytes).
    RESEARCH_DOCUMENT_MAX_BYTES: z.coerce
      .number().int().min(10_000).max(100_000_000).default(25_000_000),
    // B16 code execution: provider-gated, disabled by default. Untrusted
    // code NEVER runs in this process. judge0/piston require a separately
    // provisioned isolated service URL; test-fixture is test-env only and
    // is refused in production (see modules/practice/provider.ts).
    EXECUTION_PROVIDER: z
      .enum(["disabled", "judge0", "piston", "test-fixture"])
      .default("disabled"),
    EXECUTION_PROVIDER_URL: origin.optional(),
    EXECUTION_PROVIDER_API_KEY: z.string().min(1).optional(),

    // B18 part 2 — infrastructure adapters (all gated, honest labels).
    // Redis: unset = in-memory single-instance cache/rate-limit/presence.
    // Set only with a real Redis; the client package is an optional
    // dependency loaded dynamically (see infra/cache.ts) — configuring
    // REDIS_URL without it fails fast in production, never fakes Redis.
    REDIS_URL: z.string().refine((v)=>v.startsWith("redis://")||v.startsWith("rediss://"),"must be a redis:// or rediss:// URL").optional(),
    // Object storage: local = dev disk only (refused in production by the
    // adapter); s3 = S3-compatible (AWS S3 / Cloudflare R2 / MinIO).
    STORAGE_DRIVER: z.enum(["local","s3"]).default("local"),
    S3_ENDPOINT: origin.optional(),
    S3_BUCKET: z.string().min(1).optional(),
    S3_REGION: z.string().min(1).default("auto"),
    S3_ACCESS_KEY_ID: z.string().min(1).optional(),
    S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    // Upload malware scanning: unscanned files are not downloadable in
    // production. No scanner is bundled; a provider must be provisioned.
    MALWARE_SCAN_PROVIDER: z.enum(["none","external"]).default("none"),
    // Background worker (separate process, src/worker.ts). The API never
    // auto-starts it; jobs stay operator-processed until this is deployed.
    WORKER_ENABLED: boolFromString.default(false),
    WORKER_POLL_MS: z.coerce.number().int().min(250).max(60_000).default(2_000),
    WORKER_LEASE_MS: z.coerce.number().int().min(5_000).max(600_000).default(60_000),
    // Socket.IO Redis adapter: horizontal scaling gate. Requires REDIS_URL
    // + @socket.io/redis-adapter; untested until provisioned (phase-11).
    SOCKET_REDIS_ADAPTER: boolFromString.default(false),
    // Release identity for logs/health (set by CI/deploy; never a secret).
    APP_RELEASE: z.string().max(64).optional(),
    APP_ENV: z.enum(["local","staging","production"]).default("local"),
    EXECUTION_TIMEOUT_MS: z.coerce
      .number().int().min(1000).max(60_000).default(15_000),
  })
  .superRefine((value, ctx) => {
    const pairs: Array<[string, unknown, string, unknown]> = [
      [
        "GOOGLE_CLIENT_ID",
        value.GOOGLE_CLIENT_ID,
        "GOOGLE_CLIENT_SECRET",
        value.GOOGLE_CLIENT_SECRET,
      ],
      [
        "GITHUB_CLIENT_ID",
        value.GITHUB_CLIENT_ID,
        "GITHUB_CLIENT_SECRET",
        value.GITHUB_CLIENT_SECRET,
      ],
      ["RESEND_API_KEY", value.RESEND_API_KEY, "EMAIL_FROM", value.EMAIL_FROM],
    ];
    for (const [aName, a, bName, b] of pairs) {
      if (Boolean(a) !== Boolean(b)) {
        ctx.addIssue({
          code: "custom",
          path: [a ? bName : aName],
          message: `${aName} and ${bName} must be set together (both or neither)`,
        });
      }
    }
    // B18: a configured execution provider without its URL previously
    // degraded silently to "disabled" — fail fast on operator error.
    // In production the provider URL must be https (the API key and
    // untrusted source code travel over it).
    if (
      (value.EXECUTION_PROVIDER === "judge0" ||
        value.EXECUTION_PROVIDER === "piston") &&
      !value.EXECUTION_PROVIDER_URL
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["EXECUTION_PROVIDER_URL"],
        message: "is required when EXECUTION_PROVIDER is judge0 or piston",
      });
    }

    // B18: S3 storage is all-or-none; partial config is operator error.
    if (value.STORAGE_DRIVER === "s3") {
      for (const name of ["S3_ENDPOINT","S3_BUCKET","S3_ACCESS_KEY_ID","S3_SECRET_ACCESS_KEY"] as const) {
        if (!value[name]) ctx.addIssue({code:"custom",path:[name],message:"is required when STORAGE_DRIVER=s3"});
      }
    }
    if (value.SOCKET_REDIS_ADAPTER && !value.REDIS_URL) {
      ctx.addIssue({code:"custom",path:["REDIS_URL"],message:"is required when SOCKET_REDIS_ADAPTER=true"});
    }
    if (value.NODE_ENV === "production") {
      if (value.DEMO_MODE) {
        ctx.addIssue({
          code: "custom",
          path: ["DEMO_MODE"],
          message: "must be false in production",
        });
      }
      if (value.BETTER_AUTH_SECRET && value.BETTER_AUTH_SECRET.length < 32) {
        ctx.addIssue({
          code: "custom",
          path: ["BETTER_AUTH_SECRET"],
          message: "must be at least 32 characters in production",
        });
      }
      if (
        value.EXECUTION_PROVIDER_URL &&
        !value.EXECUTION_PROVIDER_URL.startsWith("https://")
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["EXECUTION_PROVIDER_URL"],
          message: "must be https:// in production",
        });
      }
      if (!value.DATABASE_URL) {
        ctx.addIssue({
          code: "custom",
          path: ["DATABASE_URL"],
          message: "is required in production",
        });
      }
      if (!value.BETTER_AUTH_SECRET) {
        ctx.addIssue({
          code: "custom",
          path: ["BETTER_AUTH_SECRET"],
          message: "is required in production",
        });
      }
    }
  });

function parseEnv(source: NodeJS.ProcessEnv) {
  // Treat empty strings as unset (common in CI / compose files).
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined && value.trim() !== "") cleaned[key] = value;
  }
  const result = envSchema.safeParse(cleaned);
  if (!result.success) {
    const lines = result.error.issues.map((issue) => {
      const name = issue.path.join(".") || "(env)";
      // Issue messages are authored above / by Zod and never embed values.
      return `  - ${name}: ${issue.message}`;
    });
    throw new Error(
      `Invalid API environment configuration:\n${lines.join("\n")}\n` +
        "See apps/api/.env.example for the documented variables.",
    );
  }
  return result.data;
}

const parsed = parseEnv(process.env);

function parseTrustProxy(raw: string): boolean | number | string[] {
  const value = raw.trim();
  if (value === "false" || value === "0") return false;
  if (value === "true") return true;
  if (/^\d+$/.test(value)) return Number(value);
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export const isProduction = parsed.NODE_ENV === "production";
export const isTest = parsed.NODE_ENV === "test";
export const isDevelopment = parsed.NODE_ENV === "development";

const dedupe = (values: string[]) => [...new Set(values)];

/**
 * Origins allowed for CORS and Better Auth trusted-origin checks.
 * Localhost dev origins are included ONLY outside production; in production
 * the allowlist is exactly WEB_ORIGIN + TRUSTED_ORIGINS from the environment.
 */
export const corsOrigins: string[] = dedupe([
  parsed.WEB_ORIGIN,
  ...parsed.TRUSTED_ORIGINS,
  ...(isProduction ? [] : [...DEV_ORIGINS]),
]);
export const trustedOrigins: string[] = corsOrigins;

export const env = Object.freeze({
  ...parsed,
  TRUST_PROXY: parseTrustProxy(parsed.TRUST_PROXY),
  corsOrigins,
  trustedOrigins,
});
export type Env = typeof env;

export const dbConfigured = Boolean(env.DATABASE_URL);
export const authConfigured = Boolean(
  env.DATABASE_URL && env.BETTER_AUTH_SECRET,
);
export const googleConfigured = Boolean(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET,
);
export const githubConfigured = Boolean(
  env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET,
);
export const emailConfigured = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);

export const featureFlags = Object.freeze({
  demoMode: env.DEMO_MODE,
  googleAuth: googleConfigured,
  githubAuth: githubConfigured,
  emailOtpDelivery: emailConfigured,
  emailDelivery: emailConfigured,
  rateLimiting: env.RATE_LIMIT_ENABLED,
  redisConfigured: Boolean(env.REDIS_URL),
  objectStorage: env.STORAGE_DRIVER === "s3",
  workerEnabled: env.WORKER_ENABLED,
  malwareScanning: env.MALWARE_SCAN_PROVIDER !== "none",
});

/** Non-fatal configuration warnings for the server boot log. */
export const envWarnings: string[] = [
  ...(!dbConfigured && !isProduction
    ? ["DATABASE_URL is not set: DB-backed routes will fail, /api/v1/health/db returns 503."]
    : []),
  ...(!authConfigured && !isProduction
    ? ["Auth is not configured (DATABASE_URL + BETTER_AUTH_SECRET): /api/auth/* returns 503."]
    : []),
  ...(isProduction && env.WEB_ORIGIN.includes("localhost")
    ? ["WEB_ORIGIN points at localhost in production."]
    : []),
  ...(isProduction && env.BETTER_AUTH_URL.includes("localhost")
    ? ["BETTER_AUTH_URL points at localhost in production."]
    : []),
  ...(env.TRUST_PROXY === true
    ? ["TRUST_PROXY=true trusts every proxy hop: only safe behind a proxy that strips client X-Forwarded-For; prefer a hop count or subnet list."]
    : []),
  ...(isProduction && env.EXECUTION_PROVIDER === "test-fixture"
    ? ["EXECUTION_PROVIDER=test-fixture is refused in production; execution stays unavailable."]
    : []),
  ...(isProduction && !emailConfigured
    ? ["RESEND_API_KEY/EMAIL_FROM not set: email OTP cannot be delivered in production."]
    : []),

  ...(isProduction && env.STORAGE_DRIVER === "local"
    ? ["STORAGE_DRIVER=local in production: new uploads via the object-storage adapter are refused; legacy media dir must be migrated to S3/R2 before real users (phase-09)."]
    : []),
  ...(isProduction && !env.REDIS_URL
    ? ["REDIS_URL not set: cache/rate-limit/presence are single-instance in-memory; run exactly one API instance."]
    : []),
  ...(isProduction && env.MALWARE_SCAN_PROVIDER === "none"
    ? ["MALWARE_SCAN_PROVIDER=none: uploads stay unscanned and are not downloadable in production (phase-09)."]
    : []),
];
