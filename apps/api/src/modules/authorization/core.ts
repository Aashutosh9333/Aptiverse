// B10 platform authorization: deny-by-default RBAC over assignment rows.
// Org (B05/B06), curriculum (B09) and reviewer (B03) roles grant NOTHING
// here. Legacy User.role="admin" (pre-B10 platform privilege) maps to
// SUPER_ADMIN so existing operators are not locked out; new privilege is
// only ever granted by explicit assignment (provisioning CLI / super admin
// with MFA + recent auth + reason + audit). Hiding UI is never authorization:
// every admin endpoint checks a permission server-side.
import type { NextFunction, Request, Response } from "express";
import { getAuth } from "../../lib/auth.js";
import { db } from "../../lib/db.js";
import { ForbiddenError, UnauthorizedError } from "../../shared/errors.js";

export const SYSTEM_ROLES = [
  "SUPER_ADMIN",
  "PLATFORM_ADMIN",
  "MODERATOR",
  "SUPPORT_AGENT",
  "AUDITOR",
] as const;
export type SystemRole = (typeof SYSTEM_ROLES)[number];

export const ROLE_META: Record<
  SystemRole,
  { name: string; description: string; privileged: boolean }
> = {
  SUPER_ADMIN: {
    name: "Super Admin",
    description: "Full platform control, still bound by privacy policy, dual approval and audit.",
    privileged: true,
  },
  PLATFORM_ADMIN: {
    name: "Platform Admin",
    description: "Day-to-day platform management within scoped settings.",
    privileged: true,
  },
  MODERATOR: {
    name: "Moderator",
    description: "Moderation cases, content review and restricted user actions.",
    privileged: true,
  },
  SUPPORT_AGENT: {
    name: "Support Agent",
    description: "Support tickets and limited account help.",
    privileged: false,
  },
  AUDITOR: {
    name: "Auditor",
    description: "Read-only oversight of operations, configuration and audit history.",
    privileged: false,
  },
};

export const PERMISSIONS = [
  "admin.dashboard.read",
  "admin.analytics.read",
  "admin.users.read",
  "admin.users.read_limited",
  "admin.users.enforce",
  "admin.users.suspend_temp",
  "admin.users.suspend_permanent.request",
  "admin.users.restore",
  "admin.users.sessions.revoke",
  "admin.roles.read",
  "admin.roles.manage",
  "admin.permissions.read",
  "admin.permissions.manage",
  "admin.organizations.read",
  "admin.organizations.read_limited",
  "admin.organizations.verify",
  "admin.organizations.restrict",
  "admin.reports.read",
  "admin.reports.read_limited",
  "admin.reports.triage",
  "admin.investigation.read",
  "admin.investigation.read_limited",
  "admin.investigation.notes",
  "admin.investigation.evidence.read",
  "admin.investigation.evidence.write",
  "admin.content.read",
  "admin.content.remove",
  "admin.appeals.read",
  "admin.appeals.decide",
  "admin.appeals.decide_assigned",
  "admin.config.read",
  "admin.config.write",
  "admin.config.write_limited",
  "admin.audit.read",
  "admin.audit.read_limited",
  "admin.audit.export",
  "admin.flags.read",
  "admin.flags.write",
  "admin.announcements.read",
  "admin.announcements.write",
  "admin.incidents.read",
  "admin.incidents.write",
  "admin.health.read",
  "admin.jobs.read",
  "admin.jobs.run",
  "admin.exports.request",
  "admin.exports.download",
  "admin.support.read",
  "admin.support.write",
  // B11 help/support/policies/status. "Authorized" cells are explicit
  // permissions NOT implied by role title (help.write for Support,
  // help.publish for Admin, policies.publish for Super/Admin): granted
  // only via custom-role assignment. Moderator ticket access is Limited
  // (assigned/escalated-to-moderation scope, enforced by scoped queries).
  "admin.support.read_limited",
  "admin.support.write_limited",
  "admin.support.assign",
  "admin.support.analytics_limited",
  "admin.help.read",
  "admin.help.write",
  "admin.help.publish",
  "admin.help.analytics",
  "admin.policies.read",
  "admin.policies.write",
  "admin.policies.publish",
  "admin.status.read",
  "admin.status.write",
  "admin.approvals.request",
  "admin.approvals.decide",
  "admin.security_events.read",
  // B12 community moderation (P33/P34). community.moderate = pin/lock/
  // restrict/remove/restore threads+posts; community.announce = pin a
  // discussion as a moderator announcement (a flag, never a seventh mode);
  // community.analytics.read = aggregate community metrics (auditor-safe).
  "community.moderate",
  "community.announce",
  "community.analytics.read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Permissions a custom role may only contain when created by a super admin. */
export const PRIVILEGED_PERMISSIONS: ReadonlySet<string> = new Set([
  "admin.roles.manage",
  "admin.permissions.manage",
  "admin.config.write",
  "admin.audit.export",
  "admin.users.suspend_permanent.request",
  "admin.approvals.decide",
  "admin.flags.write",
  "admin.exports.download",
  "admin.incidents.write",
  "admin.help.publish",
  "admin.policies.publish",
  "admin.status.write",
]);

/**
 * Authoritative B10 matrix (docs/backend/B10/permission-matrix.md).
 * Y=full, Limited=scoped subset below, Read=GET-only DTO, Approval=dual
 * control, -=absent from the list (deny).
 */
export const ROLE_PERMISSIONS: Record<SystemRole, Permission[]> = {
  SUPER_ADMIN: [...PERMISSIONS],
  PLATFORM_ADMIN: [
    "admin.dashboard.read", "admin.analytics.read",
    "admin.users.read", "admin.users.enforce", "admin.users.suspend_temp",
    "admin.users.suspend_permanent.request", "admin.users.restore",
    "admin.users.sessions.revoke",
    "admin.organizations.read", "admin.organizations.verify",
    "admin.organizations.restrict",
    "admin.reports.read", "admin.reports.triage",
    "admin.investigation.read", "admin.investigation.notes",
    "admin.investigation.evidence.read", "admin.investigation.evidence.write",
    "admin.content.read", "admin.content.remove",
    "admin.appeals.read", "admin.appeals.decide",
    "admin.config.read", "admin.config.write_limited",
    "admin.audit.read_limited",
    "admin.flags.read", "admin.flags.write",
    "admin.announcements.read", "admin.announcements.write",
    "admin.incidents.read", "admin.incidents.write",
    "admin.health.read", "admin.jobs.read", "admin.jobs.run",
    "admin.exports.request", "admin.exports.download",
    "admin.support.read", "admin.support.write", "admin.support.assign",
    "admin.help.read", "admin.help.write", "admin.help.analytics",
    "admin.policies.read", "admin.policies.write",
    "admin.status.read", "admin.status.write",
    "admin.approvals.request", "admin.approvals.decide",
    "admin.security_events.read",
    "community.moderate", "community.announce", "community.analytics.read",
  ],
  MODERATOR: [
    "admin.dashboard.read",
    "admin.users.read_limited", "admin.users.suspend_temp",
    "admin.organizations.read_limited",
    "admin.reports.read", "admin.reports.triage",
    "admin.investigation.read", "admin.investigation.notes",
    "admin.investigation.evidence.read", "admin.investigation.evidence.write",
    "admin.content.read", "admin.content.remove",
    "admin.appeals.read", "admin.appeals.decide_assigned",
    "admin.audit.read_limited",
    "admin.announcements.read",
    "admin.support.read_limited", "admin.support.write_limited",
    "community.moderate", "community.announce", "community.analytics.read",
  ],
  SUPPORT_AGENT: [
    "admin.dashboard.read",
    "admin.users.read_limited",
    "admin.reports.read_limited",
    "admin.support.read", "admin.support.write",
    "admin.support.analytics_limited",
    "admin.announcements.read",
  ],
  AUDITOR: [
    "admin.dashboard.read", "admin.analytics.read",
    "admin.users.read",
    "admin.roles.read", "admin.permissions.read",
    "admin.organizations.read",
    "admin.reports.read",
    "admin.investigation.read_limited",
    "admin.content.read",
    "admin.appeals.read",
    "admin.config.read",
    "admin.audit.read",
    "admin.flags.read",
    "admin.announcements.read",
    "admin.incidents.read",
    "admin.health.read", "admin.jobs.read",
    "admin.security_events.read",
    "admin.help.read", "admin.policies.read", "admin.status.read",
    "community.analytics.read",
  ],
};

/** Matrix rows for the P30 permission-matrix view (server-rendered truth). */
export const MATRIX_ROWS = [
  "Dashboard", "Users", "Privileged roles", "Permissions", "Organizations",
  "Reports", "Investigation", "Content removal", "Temporary suspension",
  "Permanent suspension", "Appeals", "Configuration", "Audit",
] as const;
export const MATRIX: Record<string, Record<SystemRole, string>> = {
  Dashboard: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Limited", SUPPORT_AGENT: "Limited", AUDITOR: "Full" },
  Users: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Limited", SUPPORT_AGENT: "Limited", AUDITOR: "Read" },
  "Privileged roles": { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "None", MODERATOR: "None", SUPPORT_AGENT: "None", AUDITOR: "Read" },
  Permissions: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "None", MODERATOR: "None", SUPPORT_AGENT: "None", AUDITOR: "Read" },
  Organizations: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Limited", SUPPORT_AGENT: "None", AUDITOR: "Read" },
  Reports: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Full", SUPPORT_AGENT: "Limited", AUDITOR: "Read" },
  Investigation: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Full", SUPPORT_AGENT: "None", AUDITOR: "Limited" },
  "Content removal": { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Full", SUPPORT_AGENT: "None", AUDITOR: "None" },
  "Temporary suspension": { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Limited", SUPPORT_AGENT: "None", AUDITOR: "None" },
  "Permanent suspension": { SUPER_ADMIN: "Approval", PLATFORM_ADMIN: "Approval", MODERATOR: "None", SUPPORT_AGENT: "None", AUDITOR: "None" },
  Appeals: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Full", MODERATOR: "Authorized", SUPPORT_AGENT: "None", AUDITOR: "Read" },
  Configuration: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Limited", MODERATOR: "None", SUPPORT_AGENT: "None", AUDITOR: "Read" },
  Audit: { SUPER_ADMIN: "Full", PLATFORM_ADMIN: "Limited", MODERATOR: "Limited", SUPPORT_AGENT: "None", AUDITOR: "Full" },
};

export interface AdminActor {
  userId: string;
  email: string;
  name: string;
  roles: string[];
  permissions: Permission[];
  isSuper: boolean;
  legacyAdmin: boolean;
  twoFactorEnabled: boolean;
}

export function hasPermission(actor: AdminActor, permission: Permission): boolean {
  return actor.permissions.includes(permission);
}
export function hasAnyPermission(actor: AdminActor, permissions: Permission[]): boolean {
  return permissions.some((p) => actor.permissions.includes(p));
}

// Bounded actor cache (10s, single instance). Assignment/role changes
// invalidate immediately in-process; expiry also bounds staleness so a
// revoked permission is never honoured beyond the window.
const actorCache = new Map<string, { actor: AdminActor; at: number }>();
export function invalidateActorCache(userId?: string): void {
  if (userId) actorCache.delete(userId);
  else actorCache.clear();
}

export async function loadAdminActor(user: {
  id: string;
  email?: string;
  name?: string;
  role?: string | null;
}): Promise<AdminActor> {
  const hit = actorCache.get(user.id);
  // Legacy role is carried by the session; a change forces reload so a
  // freshly provisioned legacy admin is not stuck behind the cache.
  const legacyMismatch = hit
    && user.role !== undefined
    && (user.role === "admin") !== hit.actor.legacyAdmin;
  if (hit && !legacyMismatch && Date.now() - hit.at < 10_000) return hit.actor;
  const now = new Date();
  const [assignments, dbUser] = await Promise.all([
    db.platformRoleAssignment.findMany({
      where: {
        userId: user.id,
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    }),
    db.user.findUnique({
      where: { id: user.id },
      select: { email: true, name: true, role: true, twoFactorEnabled: true },
    }),
  ]);
  const roles = new Set<string>();
  const permissions = new Set<Permission>();
  for (const a of assignments) {
    roles.add(a.role.key);
    for (const rp of a.role.permissions) {
      if ((PERMISSIONS as readonly string[]).includes(rp.permission.key)) {
        permissions.add(rp.permission.key as Permission);
      }
    }
  }
  const legacyAdmin = (dbUser?.role ?? user.role) === "admin";
  if (legacyAdmin) {
    roles.add("SUPER_ADMIN");
    PERMISSIONS.forEach((p) => permissions.add(p));
  }
  const actor: AdminActor = {
    userId: user.id,
    email: dbUser?.email ?? user.email ?? "",
    name: dbUser?.name ?? user.name ?? "",
    roles: [...roles],
    permissions: [...permissions],
    isSuper: roles.has("SUPER_ADMIN"),
    legacyAdmin,
    twoFactorEnabled: Boolean(dbUser?.twoFactorEnabled),
  };
  if (actorCache.size > 5000) actorCache.clear();
  actorCache.set(user.id, { actor, at: Date.now() });
  return actor;
}

type Req = Request & { adminActor?: AdminActor };
export const actorOf = (req: Request): AdminActor => (req as Req).adminActor!;

export async function withAdminActor(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError();
    (req as Req).adminActor = await loadAdminActor(req.user);
    next();
  } catch (err) {
    next(err);
  }
}

/** Deny-by-default permission guard; denials on admin routes are audited. */
export function requirePermission(...permissions: Permission[]) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const actor = actorOf(req);
      if (!hasAnyPermission(actor, permissions)) {
        // Best-effort denied-attempt audit (never blocks the 403).
        const { auditStandalone } = await import("../audit/core.js");
        await auditStandalone({
          actorId: actor.userId,
          actorRole: actor.roles[0] ?? null,
          action: "admin.permission.denied",
          targetType: "route",
          targetId: `${req.method} ${req.path}`,
          outcome: "denied",
          metadata: { required: permissions },
          requestId: req.requestId,
          ip: req.ip,
        }).catch(() => {});
        throw new ForbiddenError(
          "ADMIN_FORBIDDEN",
          `Admin permission required: ${permissions.join(" or ")}.`,
        );
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function assertPermission(actor: AdminActor, permission: Permission): void {
  if (!hasPermission(actor, permission)) {
    throw new ForbiddenError("ADMIN_FORBIDDEN", `Admin permission required: ${permission}.`);
  }
}

/**
 * MFA gate for high-risk actions (content removal, permanent suspension,
 * exports, config, incidents, flags, privileged roles). If the actor has
 * not enrolled TOTP the action is DISABLED — never simulated.
 */
export function assertMfa(actor: AdminActor): void {
  if (!actor.twoFactorEnabled) {
    throw new ForbiddenError(
      "MFA_REQUIRED",
      "Two-factor authentication must be enabled for this high-risk action. Enrol TOTP in Settings → Security, then retry.",
    );
  }
}

const FRESH_MS = 15 * 60_000;
function headersOf(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) headers.set(key, value.join(", "));
    else if (value !== undefined) headers.set(key, value);
  }
  return headers;
}

/** Recent-auth gate (B08 pattern): fresh session (≤15m) or password verify. */
export async function assertRecentAuth(req: Request, password?: string): Promise<void> {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: headersOf(req) });
  const created = session?.session
    ? new Date(session.session.createdAt).getTime()
    : 0;
  if (Date.now() - created <= FRESH_MS) return;
  if (password) {
    const credential = await db.account.findFirst({
      where: { userId: req.user!.id, providerId: "credential" },
      select: { id: true },
    });
    if (credential) {
      try {
        await auth.api.verifyPassword({ body: { password }, headers: headersOf(req) });
        return;
      } catch {
        throw new ForbiddenError("REAUTH_FAILED", "Password verification failed.");
      }
    }
  }
  throw new ForbiddenError(
    "REAUTH_REQUIRED",
    "For your security, confirm your password or sign in again to continue.",
  );
}

/** High-risk = MFA enrolled + recent authentication. */
export async function assertHighRisk(req: Request, password?: string): Promise<void> {
  assertMfa(actorOf(req));
  await assertRecentAuth(req, password);
}
