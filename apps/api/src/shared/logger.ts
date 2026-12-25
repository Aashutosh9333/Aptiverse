import { env, isProduction } from "../config/env.js";

// Structured JSON logger (one object per line) with key-based redaction.
// No external dependency. Secrets must never reach the log stream: any key
// matching SENSITIVE_KEY is replaced, at any nesting depth.

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEY =
  /password|passwd|token|cookie|authorization|secret|otp|api[-_]?key|session/i;

const MAX_DEPTH = 6;
const MAX_STRING = 2000;

export function redact(value: unknown, depth = 0, seen = new WeakSet()): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    // B18: key-based redaction misses secrets embedded in free-text
    // (error messages, URLs). Scrub credential-bearing URLs and bearer
    // tokens from string values too.
    const scrubbed = value
      .replace(/([a-z][a-z0-9+.-]*:\/\/[^:\s/@]+:)[^@\s/]+@/gi, "$1[REDACTED]@")
      .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, "Bearer [REDACTED]");
    return scrubbed.length > MAX_STRING
      ? `${scrubbed.slice(0, MAX_STRING)}…[truncated]`
      : scrubbed;
  }
  if (typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redact(value.message, depth + 1, seen) as string,
      // Stack traces are kept in development logs only; they are never
      // sent to clients (see middleware/error-handler.ts).
      ...(isProduction ? {} : { stack: value.stack }),
    };
  }
  if (depth >= MAX_DEPTH) return "[max-depth]";
  if (seen.has(value)) return "[circular]";
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, depth + 1, seen));
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SENSITIVE_KEY.test(key)
      ? "[REDACTED]"
      : redact(val, depth + 1, seen);
  }
  return out;
}

export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
}

function createLogger(bindings: Record<string, unknown> = {}): Logger {
  const write = (
    level: LogLevel,
    message: string,
    meta?: Record<string, unknown>,
  ) => {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[env.LOG_LEVEL]) return;
    const entry = {
      time: new Date().toISOString(),
      level,
      service: "aptiverse-api",
      env: env.NODE_ENV,
      msg: message,
      ...(redact(bindings) as Record<string, unknown>),
      ...(meta ? (redact(meta) as Record<string, unknown>) : {}),
    };
    const line = JSON.stringify(entry);
    if (level === "error") process.stderr.write(`${line}\n`);
    else process.stdout.write(`${line}\n`);
  };
  return {
    debug: (m, meta) => write("debug", m, meta),
    info: (m, meta) => write("info", m, meta),
    warn: (m, meta) => write("warn", m, meta),
    error: (m, meta) => write("error", m, meta),
    child: (extra) => createLogger({ ...bindings, ...extra }),
  };
}

export const logger = createLogger();
