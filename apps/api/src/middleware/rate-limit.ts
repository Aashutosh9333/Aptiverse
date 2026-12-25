import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { RateLimitError } from "../shared/errors.js";
import { logger } from "../shared/logger.js";

// In-memory sliding-window rate limiter (no new dependency). Suitable for a
// single API instance; a shared store (Redis) is a later-phase concern.
// Key: authenticated userId when known, otherwise client IP (req.ip honours
// the TRUST_PROXY setting). 429 body keeps { error: "RATE_LIMITED" } plus
// retryAfterSeconds, with Retry-After and X-RateLimit-* headers.

export interface RateLimitOptions {
  name: string;
  windowMs: number;
  max: number;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
  /** Injectable clock for tests. */
  now?: () => number;
}

const stores = new Set<Map<string, number[]>>();

/** Test helper: clear every limiter's counters. */
export function resetRateLimits(): void {
  for (const store of stores) store.clear();
}

const MAX_KEYS = 10_000;

export function createRateLimiter(options: RateLimitOptions) {
  const hits = new Map<string, number[]>();
  stores.add(hits);
  const now = options.now ?? Date.now;
  const keyGenerator =
    options.keyGenerator ??
    ((req: Request) =>
      req.user ? `user:${req.user.id}` : `ip:${req.ip ?? "unknown"}`);

  return function rateLimiter(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    if (!env.RATE_LIMIT_ENABLED || options.skip?.(req)) {
      next();
      return;
    }
    const at = now();
    const key = `${options.name}:${keyGenerator(req)}`;
    const windowStart = at - options.windowMs;

    let timestamps = hits.get(key);
    if (!timestamps) {
      if (hits.size >= MAX_KEYS) {
        // Sweep fully-expired keys to bound memory under key churn.
        for (const [k, v] of hits) {
          if (v.length === 0 || v[v.length - 1] <= windowStart) hits.delete(k);
        }
      }
      timestamps = [];
      hits.set(key, timestamps);
    }
    while (timestamps.length > 0 && timestamps[0] <= windowStart) {
      timestamps.shift();
    }

    const resetSeconds = Math.ceil(
      ((timestamps[0] ?? at) + options.windowMs) / 1000,
    );
    res.setHeader("X-RateLimit-Limit", String(options.max));
    res.setHeader("X-RateLimit-Reset", String(resetSeconds));

    if (timestamps.length >= options.max) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((timestamps[0] + options.windowMs - at) / 1000),
      );
      res.setHeader("X-RateLimit-Remaining", "0");
      res.setHeader("Retry-After", String(retryAfterSeconds));
      logger.warn("rate limit exceeded", {
        requestId: req.requestId,
        policy: options.name,
        path: req.path,
        ...(req.user ? { userId: req.user.id } : {}),
      });
      next(new RateLimitError(retryAfterSeconds));
      return;
    }

    timestamps.push(at);
    res.setHeader(
      "X-RateLimit-Remaining",
      String(Math.max(0, options.max - timestamps.length)),
    );
    next();
  };
}

// Policies (configured via RATE_LIMIT_* env vars).

/** All API traffic; health probes are exempt. */
export const generalRateLimit = createRateLimiter({
  name: "general",
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_GENERAL_MAX,
  skip: (req) =>
    req.path.startsWith("/api/v1/health"),
});

const SENSITIVE_AUTH_PATH =
  /\/(sign-in|sign-up|email-otp|forget-password|reset-password|send-verification-email|verify-email)(\/|$)/;

/** Strict limiter for credential/OTP endpoints under /api/auth/*. */
export const authRateLimit = createRateLimiter({
  name: "auth",
  windowMs: env.RATE_LIMIT_AUTH_WINDOW_MS,
  max: env.RATE_LIMIT_AUTH_MAX,
  skip: (req) => !SENSITIVE_AUTH_PATH.test(req.path),
});

/** Sensitive authenticated writes (quiz, claim, revision, decision, …). */
export const sensitiveRateLimit = createRateLimiter({
  name: "sensitive",
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_SENSITIVE_MAX,
});

/** Search/suggestions/history reads+writes (B01): generous for typing
 *  (debounced client) but bounded against scraping/enumeration. */
export const searchRateLimit = createRateLimiter({
  name: "search",
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_SEARCH_MAX,
});

/** B04 handle availability checks (enumeration-sensitive, debounced client). */
export const handleRateLimit = createRateLimiter({
  name: "handle",
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: 60,
});

/** B04 public profile reads/views (guest traffic, scraping bound). */
export const publicProfileRateLimit = createRateLimiter({
  name: "public-profile",
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: 240,
});

/** B04 contact/report submissions (spam bound). */
export const contactRateLimit = createRateLimiter({
  name: "profile-contact",
  windowMs: 15 * 60_000,
  max: 10,
});

/** B07 message sends/edits (spam bound; socket buckets mirror this). */
export const messageRateLimit = createRateLimiter({
  name: "messaging-send",
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MESSAGE_MAX,
});

/** B07 attachment uploads (bandwidth/storage abuse bound). */
export const attachmentRateLimit = createRateLimiter({
  name: "messaging-attachment",
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_ATTACHMENT_MAX,
});

/** B07 reports/blocks/invitations (harassment-vector bound). */
export const messagingSafetyRateLimit = createRateLimiter({
  name: "messaging-safety",
  windowMs: 15 * 60_000,
  max: 30,
});
