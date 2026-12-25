import type { NextFunction, Request, Response } from "express";
import { authConfigured, getAuth } from "../lib/auth.js";
import {
  ForbiddenError,
  UnauthorizedError,
  UnavailableError,
} from "../shared/errors.js";
import { logger } from "../shared/logger.js";
import { db } from "../lib/db.js";
import type { SessionUser } from "../shared/types.js";

// Authentication/authorization. Identity comes ONLY from the Better Auth
// session (cookie); client-supplied ids/roles in body or headers are never
// trusted. Error codes preserve pre-B00 behaviour (UNAUTHORIZED,
// AUTH_NOT_CONFIGURED, REVIEWER_ONLY, FORBIDDEN).

function toHeaders(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) headers.set(key, value.join(", "));
    else if (value !== undefined) headers.set(key, value);
  }
  return headers;
}


// B10 suspension gate: the Better Auth session user does not carry the
// banned fields, so enforcement state is read from the DB (10s cache,
// invalidated by enforcement writes). Suspended users may reach appeal
// endpoints only.
const banCache = new Map<string, { banned: boolean; at: number }>();
// B18: bound both auth caches — an unbounded per-user Map is a slow
// memory-growth vector on a long-lived single instance.
const AUTH_CACHE_MAX = 10_000;
function cacheSet<V>(cache: Map<string, V>, key: string, value: V): void {
  if (cache.size >= AUTH_CACHE_MAX && !cache.has(key)) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}
export function invalidateBanCache(userId: string): void {
  banCache.delete(userId);
}
export async function isSuspended(userId: string): Promise<boolean> {
  const hit = banCache.get(userId);
  if (hit && Date.now() - hit.at < 10_000) return hit.banned;
  try {
    const row = await db.user.findUnique({
      where: { id: userId },
      select: { banned: true, banExpires: true },
    });
    const banned = Boolean(
      row?.banned && (!row.banExpires || row.banExpires.getTime() > Date.now()),
    );
    cacheSet(banCache, userId, { banned, at: Date.now() });
    return banned;
  } catch {
    return false;
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!authConfigured) {
    next(
      new UnavailableError(
        "AUTH_NOT_CONFIGURED",
        "Set DATABASE_URL and BETTER_AUTH_SECRET, run pnpm db:generate, then restart.",
      ),
    );
    return;
  }
  let user: SessionUser | undefined;
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: toHeaders(req) });
    user = session?.user as SessionUser | undefined;
  } catch (err) {
    logger.warn("session lookup failed", { requestId: req.requestId, err });
    next(new UnauthorizedError());
    return;
  }
  if (!user) {
    next(new UnauthorizedError());
    return;
  }
  if (await isSuspended(user.id)) {
    // B10: suspended users may reach appeal endpoints only (secure,
    // authenticated, own-enforcement scoped in the handler).
    if (!req.path.startsWith("/api/v1/moderation-appeals")) {
      next(new ForbiddenError("USER_BANNED", "This account is suspended. You may submit an appeal."));
      return;
    }
  }
  // B08 lifecycle gate: deactivated / deletion-pending accounts may only
  // reach settings (reactivate/cancel) until they choose. Cached 30s per
  // user (single instance; lifecycle transitions also revoke sessions).
  const lifecycleState = await lifecycleStateOf(user.id);
  if (lifecycleState !== "active" && !req.path.startsWith("/api/v1/me/settings")) {
    next(
      new ForbiddenError(
        lifecycleState === "deactivated"
          ? "ACCOUNT_DEACTIVATED"
          : "ACCOUNT_DELETION_PENDING",
        lifecycleState === "deactivated"
          ? "This account is deactivated. Reactivate it in Settings to continue."
          : "Account deletion is pending. Cancel it in Settings to continue.",
      ),
    );
    return;
  }
  req.user = user;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  next();
}

const lifecycleCache = new Map<string, { state: string; at: number }>();
export function invalidateLifecycleCache(userId: string): void {
  lifecycleCache.delete(userId);
}
async function lifecycleStateOf(userId: string): Promise<string> {
  const hit = lifecycleCache.get(userId);
  if (hit && Date.now() - hit.at < 30_000) return hit.state;
  try {
    const row = await db.accountLifecycle.findUnique({
      where: { userId },
      select: { state: true },
    });
    const state = row?.state ?? "active";
    cacheSet(lifecycleCache, userId, { state, at: Date.now() });
    return state;
  } catch {
    return "active";
  }
}

/**
 * Optional authentication (B01 search): attaches req.user when a valid
 * session exists, otherwise continues as guest. A banned account is still
 * blocked (403) rather than silently downgraded to guest. Handlers that
 * need identity for personal data must check req.user themselves (401).
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!authConfigured) {
    next();
    return;
  }
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: toHeaders(req) });
    const user = session?.user as SessionUser | undefined;
    if (user) {
      if (await isSuspended(user.id)) {
        next(new ForbiddenError("USER_BANNED", "This account is suspended."));
        return;
      }
      // B18: deactivated / deletion-pending accounts must not be treated
      // as authenticated on optional-auth (personalised) endpoints either;
      // requireAuth already gates them to Settings. Downgrade to guest
      // here so public content still loads without personal data.
      if ((await lifecycleStateOf(user.id)) === "active") {
        req.user = user;
      }
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Pragma", "no-cache");
    }
  } catch (err) {
    // Invalid/expired cookie on a public endpoint = guest, not an error.
    logger.warn("optional session lookup failed; continuing as guest", {
      requestId: req.requestId,
      err,
    });
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!req.user.role || !roles.includes(req.user.role)) {
      next(new ForbiddenError());
      return;
    }
    next();
  };
}

/** Reviewer or admin; preserves the REVIEWER_ONLY error code. */
export function requireReviewer(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }
  if (req.user.role !== "reviewer" && req.user.role !== "admin") {
    next(new ForbiddenError("REVIEWER_ONLY", "Reviewer access required."));
    return;
  }
  next();
}

export function isOwnerOrRole(
  req: Request,
  ownerId: string,
  roles: string[] = ["admin"],
): boolean {
  if (!req.user) return false;
  return (
    req.user.id === ownerId ||
    (req.user.role !== null &&
      req.user.role !== undefined &&
      roles.includes(req.user.role))
  );
}

/** Throws ForbiddenError unless the session user owns the resource (or has an allowed role). */
export function assertOwnerOrRole(
  req: Request,
  ownerId: string,
  roles: string[] = ["admin"],
): void {
  if (!isOwnerOrRole(req, ownerId, roles)) {
    throw new ForbiddenError();
  }
}
