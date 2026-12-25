import { Router, type Request, type Response } from "express";
import { z } from "zod";
import {
  emailConfigured,
  env,
  githubConfigured,
  googleConfigured,
} from "../../config/env.js";
import { getAuth } from "../../lib/auth.js";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import {
  invalidateLifecycleCache,
  requireAuth,
  requireRole,
} from "../../middleware/auth.js";
import {
  authRateLimit,
  sensitiveRateLimit,
} from "../../middleware/rate-limit.js";
import {
  ApiError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors.js";
import { disconnectUserSockets } from "../messaging/events.js";
import {
  describeUserAgent,
  ensureSettings,
  maskIp,
  recordSecurityEvent,
  SECURITY_EVENT_TYPES,
} from "./core.js";
import {
  deleteExportFile,
  expireExports,
  EXPORT_SECTIONS,
  generateExport,
  readExportFile,
} from "./export.js";
import { processDueDeletions } from "./lifecycle.js";
import { parse } from "./routes.js";

// B08 security surface: thin, audited wrappers over official Better Auth
// server APIs (password/MFA/OAuth/sessions). No own hashing, tokens or
// crypto anywhere. Consequential operations require recent authentication:
// a session created within 15 minutes (Better Auth freshAge) OR the current
// password verified through Better Auth. OAuth-only accounts must re-login.

export const router = Router();

const FRESH_MS = 15 * 60_000;

function headersOf(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) headers.set(key, value.join(", "));
    else if (value !== undefined) headers.set(key, value);
  }
  return headers;
}

async function currentSession(req: Request) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: headersOf(req) });
  return session?.session as
    | { id: string; createdAt: Date | string; expiresAt: Date | string }
    | undefined;
}

async function hasPassword(userId: string): Promise<boolean> {
  const row = await db.account.findFirst({
    where: { userId, providerId: "credential" },
    select: { id: true },
  });
  return Boolean(row);
}

/** Recent-auth gate. Throws 403 REAUTH_REQUIRED when neither fresh nor password-verified. */
async function assertRecentAuth(req: Request, password?: string): Promise<void> {
  const session = await currentSession(req);
  const created = session ? new Date(session.createdAt).getTime() : 0;
  if (Date.now() - created <= FRESH_MS) return;
  if (password && (await hasPassword(req.user!.id))) {
    const auth = await getAuth();
    try {
      await auth.api.verifyPassword({
        body: { password },
        headers: headersOf(req),
      });
      return;
    } catch {
      throw new ForbiddenError("REAUTH_FAILED", "Password verification failed.");
    }
  }
  throw new ForbiddenError(
    "REAUTH_REQUIRED",
    "For your security, confirm your password or sign in again to continue.",
  );
}

/** Map Better Auth errors to our envelope without leaking internals. */
function baError(err: unknown, fallback: string): ApiError {
  const e = err as { statusCode?: number; status?: number; body?: { code?: string; message?: string }; message?: string };
  const status = e.statusCode ?? e.status ?? 400;
  const code = e.body?.code ?? "AUTH_OPERATION_FAILED";
  const message =
    status >= 500 ? fallback : (e.body?.message ?? e.message ?? fallback);
  return new ApiError(Math.min(Math.max(status, 400), 503), code, message);
}

// Better Auth server calls may rotate/revoke the session cookie
// (password change, TOTP verify, unlink...). Always request headers and
// forward Set-Cookie, otherwise the caller's session silently dies.
async function ba<T>(
  res: Response,
  fn: () => Promise<{ headers: Headers; response: T }>,
  fallback: string,
): Promise<T> {
  try {
    const { headers, response } = await fn();
    const cookies = typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : [headers.get("set-cookie")].filter(Boolean) as string[];
    if (cookies.length) res.setHeader("Set-Cookie", cookies);
    return response;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw baError(err, fallback);
  }
}

const passwordField = z.string().min(8).max(128);
const optionalPassword = z.string().min(1).max(128).optional();

// ---------- Password ----------

router.post(
  "/api/v1/me/settings/security/password/change",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({
        currentPassword: z.string().min(1).max(128),
        newPassword: passwordField,
        revokeOtherSessions: z.boolean().default(true),
      }).strict(),
      req.body,
    );
    if (body.newPassword === body.currentPassword) {
      throw new ValidationError("PASSWORD_UNCHANGED", "New password must differ from the current one.");
    }
    const auth = await getAuth();
    await ba(
      res,
      () =>
        auth.api.changePassword({
          body: {
            currentPassword: body.currentPassword,
            newPassword: body.newPassword,
            revokeOtherSessions: body.revokeOtherSessions,
          },
          headers: headersOf(req), returnHeaders: true,
        }),
      "Could not change password.",
    );
    await recordSecurityEvent(req.user!.id, "password_changed", {
      ip: req.ip, userAgent: req.headers["user-agent"], metadata: { via: "change" },
    });
    if (body.revokeOtherSessions) disconnectUserSockets(req.user!.id);
    res.json({ ok: true, otherSessionsRevoked: body.revokeOtherSessions });
  }),
);

router.post(
  "/api/v1/me/settings/security/password/set",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    // OAuth-only accounts setting a first password (Better Auth setPassword).
    const body = parse(
      z.object({ newPassword: passwordField, password: optionalPassword }).strict(),
      req.body,
    );
    if (await hasPassword(req.user!.id)) {
      throw new ConflictError("PASSWORD_EXISTS", "A password is already set. Use change password instead.");
    }
    await assertRecentAuth(req, body.password);
    const auth = await getAuth();
    await ba(
      res,
      () => auth.api.setPassword({ body: { newPassword: body.newPassword }, headers: headersOf(req), returnHeaders: true }),
      "Could not set password.",
    );
    await recordSecurityEvent(req.user!.id, "password_changed", {
      ip: req.ip, userAgent: req.headers["user-agent"], metadata: { via: "set" },
    });
    res.json({ ok: true });
  }),
);

router.post(
  "/api/v1/settings/password/reset-request",
  authRateLimit,
  asyncHandler(async (req, res) => {
    // Enumeration-safe: identical response whether or not the email exists,
    // and whether or not delivery is configured.
    const body = parse(z.object({ email: z.string().email().max(254) }).strict(), req.body);
    try {
      const auth = await getAuth();
      await auth.api.requestPasswordReset({
        body: { email: body.email.toLowerCase(), redirectTo: `${env.WEB_ORIGIN}/settings` },
        headers: headersOf(req),
      });
      const user = await db.user.findUnique({
        where: { email: body.email.toLowerCase() },
        select: { id: true },
      });
      if (user) {
        await recordSecurityEvent(user.id, "password_reset_requested", { ip: req.ip });
      }
    } catch {
      // Deliberately swallowed: no enumeration signal.
    }
    res.status(202).json({
      ok: true,
      message: "If an account exists for that email, a reset link has been sent.",
      emailDeliveryConfigured: emailConfigured,
    });
  }),
);

// ---------- Email verification / change ----------

router.post(
  "/api/v1/me/settings/security/email/resend-verification",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    if (req.user!.emailVerified) {
      res.json({ ok: true, alreadyVerified: true });
      return;
    }
    const auth = await getAuth();
    await ba(
      res,
      () =>
        auth.api.sendVerificationEmail({
          body: { email: req.user!.email, callbackURL: `${env.WEB_ORIGIN}/settings` },
          headers: headersOf(req), returnHeaders: true,
        }),
      "Could not send verification email.",
    );
    res.json({ ok: true, emailDeliveryConfigured: emailConfigured });
  }),
);

router.post(
  "/api/v1/me/settings/security/email/change",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({
        newEmail: z.string().email().max(254),
        password: optionalPassword,
      }).strict(),
      req.body,
    );
    const newEmail = body.newEmail.toLowerCase();
    if (newEmail === req.user!.email.toLowerCase()) {
      throw new ValidationError("EMAIL_UNCHANGED", "That is already your email address.");
    }
    await assertRecentAuth(req, body.password);
    const taken = await db.user.findUnique({ where: { email: newEmail }, select: { id: true } });
    if (taken) {
      throw new ConflictError("EMAIL_TAKEN", "That email address is already in use.");
    }
    const auth = await getAuth();
    await ba(
      res,
      () =>
        auth.api.changeEmail({
          body: { newEmail, callbackURL: `${env.WEB_ORIGIN}/settings` },
          headers: headersOf(req), returnHeaders: true,
        }),
      "Could not start email change.",
    );
    await recordSecurityEvent(req.user!.id, "email_change_requested", {
      ip: req.ip, userAgent: req.headers["user-agent"],
    });
    res.json({
      ok: true,
      message: req.user!.emailVerified
        ? "Confirmation sent to your current email. The new address activates only after both steps complete."
        : "Verification sent to the new address. It activates only after verification.",
      emailDeliveryConfigured: emailConfigured,
    });
  }),
);

// ---------- Two-factor (official Better Auth plugin) ----------

router.post(
  "/api/v1/me/settings/security/two-factor/enable",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(z.object({ password: z.string().min(1).max(128) }).strict(), req.body);
    const auth = await getAuth();
    // Returns totpURI + backupCodes exactly once; never logged or stored by us.
    const result = await ba(
      res,
      () =>
        auth.api.enableTwoFactor({
          body: { password: body.password, method: "totp" as const, issuer: "APTIVERSE" },
          headers: headersOf(req), returnHeaders: true,
        }),
      "Could not start two-factor setup.",
    );
    res.json({
      totpURI: (result as { totpURI?: string }).totpURI ?? null,
      backupCodes: (result as { backupCodes?: string[] }).backupCodes ?? [],
      message: "Scan the QR code, then confirm with a 6-digit code. Two-factor is not active until verified.",
    });
  }),
);

router.post(
  "/api/v1/me/settings/security/two-factor/verify",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(z.object({ code: z.string().regex(/^\d{6}$/) }).strict(), req.body);
    const auth = await getAuth();
    await ba(
      res,
      () => auth.api.verifyTOTP({ body: { code: body.code }, headers: headersOf(req), returnHeaders: true }),
      "That code did not verify.",
    );
    await recordSecurityEvent(req.user!.id, "two_factor_enabled", {
      ip: req.ip, userAgent: req.headers["user-agent"],
    });
    res.json({ ok: true, twoFactorEnabled: true });
  }),
);

router.post(
  "/api/v1/me/settings/security/two-factor/disable",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(z.object({ password: z.string().min(1).max(128) }).strict(), req.body);
    const auth = await getAuth();
    await ba(
      res,
      () => auth.api.disableTwoFactor({ body: { password: body.password }, headers: headersOf(req), returnHeaders: true }),
      "Could not disable two-factor.",
    );
    await recordSecurityEvent(req.user!.id, "two_factor_disabled", {
      ip: req.ip, userAgent: req.headers["user-agent"],
    });
    res.json({ ok: true, twoFactorEnabled: false });
  }),
);

router.post(
  "/api/v1/me/settings/security/two-factor/backup-codes",
  requireAuth,
  authRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(z.object({ password: z.string().min(1).max(128) }).strict(), req.body);
    const auth = await getAuth();
    const result = await ba(
      res,
      () =>
        auth.api.generateBackupCodes({
          body: { password: body.password },
          headers: headersOf(req), returnHeaders: true,
        }),
      "Could not generate recovery codes.",
    );
    await recordSecurityEvent(req.user!.id, "recovery_codes_generated", {
      ip: req.ip, userAgent: req.headers["user-agent"],
    });
    res.json({
      backupCodes: (result as { backupCodes?: string[] }).backupCodes ?? [],
      message: "Store these somewhere safe. Previous codes no longer work; each code works once.",
    });
  }),
);

// ---------- Sessions ----------

router.get(
  "/api/v1/me/settings/security/sessions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [session, rows] = await Promise.all([
      currentSession(req),
      db.session.findMany({
        where: { userId: req.user!.id, expiresAt: { gt: new Date() } },
        select: {
          id: true, ipAddress: true, userAgent: true,
          createdAt: true, updatedAt: true, expiresAt: true,
        },
        orderBy: { updatedAt: "desc" },
        take: 50,
      }),
    ]);
    res.json({
      items: rows.map((s) => {
        const { device, browser } = describeUserAgent(s.userAgent);
        return {
          id: s.id,
          current: session?.id === s.id,
          device,
          browser,
          ipMasked: maskIp(s.ipAddress),
          signedInAt: s.createdAt.toISOString(),
          lastActiveAt: s.updatedAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
        };
      }),
    });
  }),
);

router.delete(
  "/api/v1/me/settings/security/sessions/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(z.object({ password: optionalPassword }).strict(), req.body ?? {});
    const session = await currentSession(req);
    const targetId = String(req.params.id);
    if (session?.id === targetId) {
      throw new ValidationError("CURRENT_SESSION", "Use sign out to end the current session.");
    }
    await assertRecentAuth(req, body.password);
    // Token stays server-side: looked up by id+owner, passed to Better Auth.
    const target = await db.session.findFirst({
      where: { id: targetId, userId: req.user!.id },
      select: { token: true },
    });
    if (!target) throw new NotFoundError("SESSION_NOT_FOUND", "Session not found.");
    const auth = await getAuth();
    await ba(
      res,
      () => auth.api.revokeSession({ body: { token: target.token }, headers: headersOf(req), returnHeaders: true }),
      "Could not revoke session.",
    );
    disconnectUserSockets(req.user!.id);
    await recordSecurityEvent(req.user!.id, "session_revoked", {
      ip: req.ip, userAgent: req.headers["user-agent"],
    });
    res.json({ ok: true });
  }),
);

router.post(
  "/api/v1/me/settings/security/sessions/revoke-others",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(z.object({ password: optionalPassword }).strict(), req.body ?? {});
    await assertRecentAuth(req, body.password);
    const auth = await getAuth();
    await ba(
      res,
      () => auth.api.revokeOtherSessions({ headers: headersOf(req), returnHeaders: true }),
      "Could not revoke other sessions.",
    );
    disconnectUserSockets(req.user!.id);
    await recordSecurityEvent(req.user!.id, "sessions_revoked_others", {
      ip: req.ip, userAgent: req.headers["user-agent"],
    });
    res.json({ ok: true });
  }),
);

// ---------- Connected accounts ----------

router.get(
  "/api/v1/me/settings/connected-accounts",
  requireAuth,
  asyncHandler(async (req, res) => {
    const accounts = await db.account.findMany({
      where: { userId: req.user!.id },
      select: { providerId: true, scope: true, createdAt: true },
    });
    const byProvider = new Map(accounts.map((a) => [a.providerId, a]));
    const view = (provider: string, configured: boolean) => {
      const row = byProvider.get(provider);
      return {
        provider,
        configured,
        connected: Boolean(row),
        scopes: row?.scope ? row.scope.split(/[ ,]/).filter(Boolean) : [],
        connectedAt: row ? row.createdAt.toISOString() : null,
        // OAuth tokens are never serialized.
      };
    };
    res.json({
      items: [
        view("google", googleConfigured),
        view("github", githubConfigured),
        { provider: "linkedin", configured: false, connected: false, scopes: [], connectedAt: null },
      ],
      hasPassword: byProvider.has("credential"),
      signInMethods: accounts.length,
    });
  }),
);

router.delete(
  "/api/v1/me/settings/connected-accounts/:provider",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(z.object({ password: optionalPassword }).strict(), req.body ?? {});
    const provider = String(req.params.provider);
    if (!["google", "github"].includes(provider)) {
      throw new ValidationError("UNKNOWN_PROVIDER", "Only Google and GitHub can be connected.");
    }
    await assertRecentAuth(req, body.password);
    const account = await db.account.findFirst({
      where: { userId: req.user!.id, providerId: provider },
      select: { id: true },
    });
    if (!account) throw new NotFoundError("ACCOUNT_NOT_CONNECTED", "That account is not connected.");
    const auth = await getAuth();
    // Better Auth enforces fresh session + never unlinking the last method.
    await ba(
      res,
      () => auth.api.unlinkAccount({ body: { accountId: account.id }, headers: headersOf(req), returnHeaders: true }),
      "Could not disconnect account.",
    );
    await recordSecurityEvent(req.user!.id, "oauth_disconnected", {
      ip: req.ip, userAgent: req.headers["user-agent"], metadata: { provider },
    });
    res.json({ ok: true });
  }),
);

// ---------- Security activity ----------

router.get(
  "/api/v1/me/settings/security/events",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({
        limit: z.coerce.number().int().min(1).max(100).default(30),
        cursor: z.string().max(128).optional(),
        type: z.enum(SECURITY_EVENT_TYPES).optional(),
      }).strict(),
      req.query,
    );
    const rows = await db.securityEvent.findMany({
      where: {
        userId: req.user!.id,
        ...(query.type ? { type: query.type } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: query.limit + 1,
      ...(query.cursor
        ? { cursor: { id: query.cursor }, skip: 1 }
        : {}),
      select: {
        id: true, type: true, ipMasked: true, userAgent: true,
        metadata: true, createdAt: true,
      },
    });
    const page = rows.slice(0, query.limit);
    res.json({
      items: page.map((e) => {
        const { device, browser } = describeUserAgent(e.userAgent);
        return {
          id: e.id, type: e.type, ipMasked: e.ipMasked, device, browser,
          metadata: e.metadata, createdAt: e.createdAt.toISOString(),
        };
      }),
      nextCursor: rows.length > query.limit ? page[page.length - 1].id : null,
    });
  }),
);

// ---------- Data export ----------

const exportDto = (row: {
  id: string; format: string; status: string; sections: string[];
  sizeBytes: number | null; expiresAt: Date | null;
  completedAt: Date | null; createdAt: Date;
}) => ({
  id: row.id,
  format: row.format,
  status: row.status,
  sections: row.sections,
  sizeBytes: row.sizeBytes,
  expiresAt: row.expiresAt?.toISOString() ?? null,
  completedAt: row.completedAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
});

router.get(
  "/api/v1/me/settings/data/exports",
  requireAuth,
  asyncHandler(async (req, res) => {
    await expireExports(req.user!.id);
    const rows = await db.dataExportRequest.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    res.json({ items: rows.map(exportDto), sections: [...EXPORT_SECTIONS] });
  }),
);

router.post(
  "/api/v1/me/settings/data/exports",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({
        format: z.enum(["json", "csv"]).default("json"),
        sections: z.array(z.enum(EXPORT_SECTIONS)).max(EXPORT_SECTIONS.length).optional(),
        password: optionalPassword,
      }).strict(),
      req.body,
    );
    await assertRecentAuth(req, body.password);
    const recent = await db.dataExportRequest.count({
      where: {
        userId: req.user!.id,
        createdAt: { gt: new Date(Date.now() - 24 * 3600_000) },
      },
    });
    if (recent >= 5) {
      throw new ApiError(429, "EXPORT_RATE_LIMITED", "Export limit reached for today. Try again tomorrow.");
    }
    const row = await db.dataExportRequest.create({
      data: {
        userId: req.user!.id,
        format: body.format,
        sections: body.sections?.length ? [...new Set(body.sections)] : [...EXPORT_SECTIONS],
      },
    });
    await recordSecurityEvent(req.user!.id, "data_export_requested", {
      ip: req.ip, userAgent: req.headers["user-agent"],
      metadata: { format: body.format, sections: row.sections.length },
    });
    // Bounded synchronous generation (row caps in export.ts); status is
    // honest pending/processing/ready/failed, never simulated.
    await generateExport(row.id);
    const fresh = await db.dataExportRequest.findUniqueOrThrow({ where: { id: row.id } });
    res.status(201).json({ item: exportDto(fresh) });
  }),
);

router.get(
  "/api/v1/me/settings/data/exports/:id/download",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    await expireExports(req.user!.id);
    const row = await db.dataExportRequest.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!row || row.status !== "ready" || !row.storageKey) {
      throw new NotFoundError("EXPORT_NOT_READY", "Export not found or no longer available.");
    }
    const content = await readExportFile(row.storageKey);
    await recordSecurityEvent(req.user!.id, "data_export_downloaded", {
      ip: req.ip, userAgent: req.headers["user-agent"],
    });
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="aptiverse-export.${row.format === "csv" ? "csv" : "json"}"`,
    );
    res.type(row.format === "csv" ? "text/csv" : "application/json").send(content);
  }),
);

router.delete(
  "/api/v1/me/settings/data/exports/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const row = await db.dataExportRequest.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!row) throw new NotFoundError("EXPORT_NOT_FOUND", "Export not found.");
    await deleteExportFile(row.storageKey);
    await db.dataExportRequest.delete({ where: { id: row.id } });
    res.json({ ok: true });
  }),
);

// ---------- Account lifecycle ----------

async function lifecycleOf(userId: string) {
  const settings = await ensureSettings(userId);
  return settings.lifecycle;
}

router.post(
  "/api/v1/me/settings/lifecycle/deactivate",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({ confirm: z.literal("DEACTIVATE"), password: optionalPassword }).strict(),
      req.body,
    );
    await assertRecentAuth(req, body.password);
    const lifecycle = await lifecycleOf(req.user!.id);
    if (lifecycle.state !== "active") {
      throw new ConflictError("INVALID_STATE", `Account is ${lifecycle.state}, not active.`);
    }
    await db.$transaction(async (tx) => {
      await tx.accountLifecycle.update({
        where: { userId: req.user!.id },
        data: { state: "deactivated", deactivatedAt: new Date(), version: { increment: 1 } },
      });
      await recordSecurityEvent(req.user!.id, "account_deactivated", {
        ip: req.ip, userAgent: req.headers["user-agent"], tx,
      });
    });
    // Revoke every session (including current) + realtime sockets.
    await db.session.deleteMany({ where: { userId: req.user!.id } });
    invalidateLifecycleCache(req.user!.id);
    disconnectUserSockets(req.user!.id);
    res.json({
      ok: true,
      message: "Account deactivated. Your profile is hidden and you have been signed out everywhere. Sign in again to reactivate.",
    });
  }),
);

router.post(
  "/api/v1/me/settings/lifecycle/reactivate",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    parse(z.object({}).strict(), req.body ?? {});
    const lifecycle = await lifecycleOf(req.user!.id);
    if (lifecycle.state !== "deactivated") {
      throw new ConflictError("INVALID_STATE", `Account is ${lifecycle.state}, not deactivated.`);
    }
    await db.$transaction(async (tx) => {
      await tx.accountLifecycle.update({
        where: { userId: req.user!.id },
        data: { state: "active", deactivatedAt: null, version: { increment: 1 } },
      });
      await recordSecurityEvent(req.user!.id, "account_reactivated", {
        ip: req.ip, userAgent: req.headers["user-agent"], tx,
      });
    });
    invalidateLifecycleCache(req.user!.id);
    res.json({ ok: true });
  }),
);

router.post(
  "/api/v1/me/settings/lifecycle/deletion",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({
        confirm: z.literal("DELETE"),
        reason: z.string().trim().max(300).optional(),
        password: optionalPassword,
      }).strict(),
      req.body,
    );
    await assertRecentAuth(req, body.password);
    const lifecycle = await lifecycleOf(req.user!.id);
    if (lifecycle.state === "deletion_pending" || lifecycle.state === "deleted") {
      throw new ConflictError("INVALID_STATE", `Account is already ${lifecycle.state}.`);
    }
    const scheduledAt = new Date(
      Date.now() + env.ACCOUNT_DELETION_GRACE_DAYS * 24 * 3600_000,
    );
    await db.$transaction(async (tx) => {
      await tx.accountLifecycle.update({
        where: { userId: req.user!.id },
        data: {
          state: "deletion_pending",
          deletionRequestedAt: new Date(),
          deletionScheduledAt: scheduledAt,
          deletionCancelledAt: null,
          reason: body.reason ?? null,
          version: { increment: 1 },
        },
      });
      await recordSecurityEvent(req.user!.id, "deletion_requested", {
        ip: req.ip, userAgent: req.headers["user-agent"], tx,
      });
    });
    await db.session.deleteMany({
      where: { userId: req.user!.id, id: { not: (await currentSession(req))?.id ?? "" } },
    });
    invalidateLifecycleCache(req.user!.id);
    disconnectUserSockets(req.user!.id);
    res.json({
      ok: true,
      deletionScheduledAt: scheduledAt.toISOString(),
      graceDays: env.ACCOUNT_DELETION_GRACE_DAYS,
      message: `Deletion scheduled. Sign in and cancel within ${env.ACCOUNT_DELETION_GRACE_DAYS} days to keep your account.`,
    });
  }),
);

router.post(
  "/api/v1/me/settings/lifecycle/deletion/cancel",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    parse(z.object({}).strict(), req.body ?? {});
    const lifecycle = await lifecycleOf(req.user!.id);
    if (lifecycle.state !== "deletion_pending") {
      throw new ConflictError("INVALID_STATE", "No deletion is pending for this account.");
    }
    await db.$transaction(async (tx) => {
      await tx.accountLifecycle.update({
        where: { userId: req.user!.id },
        data: {
          state: lifecycle.deactivatedAt ? "deactivated" : "active",
          deletionScheduledAt: null,
          deletionCancelledAt: new Date(),
          reason: null,
          version: { increment: 1 },
        },
      });
      await recordSecurityEvent(req.user!.id, "deletion_cancelled", {
        ip: req.ip, userAgent: req.headers["user-agent"], tx,
      });
    });
    invalidateLifecycleCache(req.user!.id);
    res.json({ ok: true });
  }),
);

/** Operator endpoint: process due deletions (also runnable as a cron job). */
router.post(
  "/api/v1/admin/account-deletions/process",
  requireAuth,
  requireRole("admin"),
  sensitiveRateLimit,
  asyncHandler(async (_req, res) => {
    res.json(await processDueDeletions());
  }),
);
