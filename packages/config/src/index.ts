/**
 * @aptiverse/config — shared constants for web and api.
 * Values only; no environment access (env parsing stays in each app so
 * secrets never leak into a shared, browser-importable package).
 */
import type { Role } from "@aptiverse/types";

/** Versioned REST base path mounted by apps/api. */
export const API_BASE_PATH = "/api/v1" as const;

/** Better Auth handler mount path. */
export const AUTH_BASE_PATH = "/api/auth" as const;

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Default local dev ports (production values come from env). */
export const WEB_DEFAULT_PORT = 3000;
export const API_DEFAULT_PORT = 4000;

/** JSON body size limit configured on the Express app. */
export const JSON_BODY_LIMIT = "1mb" as const;

/**
 * Rate-limit defaults for the API limiter (B00). Auth is deliberately tight
 * (credential stuffing), general API traffic looser. Apps may override via
 * env; these are the shared fallbacks, not a substitute for edge limiting.
 */
export const RATE_LIMITS = {
  auth: { windowMs: 60_000, max: 10 },
  api: { windowMs: 60_000, max: 300 },
  /** Write-heavy / abuse-prone actions: quiz, claim, review decision. */
  sensitiveWrite: { windowMs: 60_000, max: 30 },
} as const;

export type RateLimitName = keyof typeof RATE_LIMITS;
export interface RateLimitConfig {
  windowMs: number;
  max: number;
}

/** All roles the platform recognises; keep in sync with @aptiverse/types Role. */
export const SUPPORTED_ROLES = ["learner", "reviewer", "admin"] as const satisfies readonly Role[];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (SUPPORTED_ROLES as readonly string[]).includes(value);
}

/** Roles allowed to review submissions (mirrors phase2 route checks). */
export const REVIEWER_ROLES = ["reviewer", "admin"] as const satisfies readonly Role[];

export function canReview(role: Role | null | undefined): boolean {
  return role === "reviewer" || role === "admin";
}
