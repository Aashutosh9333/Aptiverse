import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { env } from "../config/env.js";

// HTTP security middleware. This API serves JSON only (plus Better Auth
// redirects), so the CSP can be maximally strict: nothing may load or frame
// API responses. CORS is an explicit allowlist (WEB_ORIGIN + TRUSTED_ORIGINS,
// plus localhost dev origins outside production) with credentials — never a
// wildcard. Disallowed origins simply receive no CORS headers, so browsers
// block them while non-browser clients are unaffected (pre-B00 behaviour).

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: "same-site" },
  referrerPolicy: { policy: "no-referrer" },
});

export const corsMiddleware = cors({
  origin(origin, callback) {
    // No Origin header: same-origin navigation, curl, server-to-server.
    if (!origin) {
      callback(null, true);
      return;
    }
    callback(null, env.corsOrigins.includes(origin.replace(/\/$/, "")));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id", "X-File-Name"],
  exposedHeaders: [
    "X-Request-Id",
    "X-RateLimit-Limit",
    "X-RateLimit-Remaining",
    "X-RateLimit-Reset",
    "Retry-After",
  ],
  maxAge: 600,
});

/** JSON body parser with a 1mb cap (unchanged from pre-B00). */
export const jsonBodyParser = express.json({ limit: "1mb" });

/**
 * Authenticated and auth responses must never be stored by caches/proxies.
 * Runs before route auth, so it keys off the session cookie's presence;
 * middleware/auth.ts also sets it once the user is known.
 */
export function cacheControl(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const isAuthPath = req.path.startsWith("/api/auth");
  const hasSessionCookie = (req.headers.cookie ?? "").includes("better-auth");
  // B18: bearer-token clients get the same no-store treatment as cookie
  // sessions, and caches are told the response varies by credentials.
  const hasAuthorization = Boolean(req.headers.authorization);
  if (isAuthPath || hasSessionCookie || hasAuthorization) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Vary", "Cookie, Authorization, Origin");
  }
  next();
}
