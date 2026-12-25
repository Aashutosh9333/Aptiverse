// B10 Administration API (P30): overview/analytics from actual counts,
// user/organization oversight with field-filtered DTOs, RBAC management.
// Every route is permission-guarded server-side; DTOs never contain
// password hashes, tokens, OAuth data, diaries, notes or message bodies.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, isUniqueViolation,
} from "../../shared/errors.js";
import {
  actorOf, assertHighRisk, assertPermission, assertRecentAuth, hasAnyPermission,
  hasPermission, invalidateActorCache, requirePermission, withAdminActor,
  MATRIX, MATRIX_ROWS, PERMISSIONS, PRIVILEGED_PERMISSIONS, ROLE_META,
  SYSTEM_ROLES, type AdminActor, type Permission,
} from "../authorization/core.js";
import { audit } from "../audit/core.js";
import { applyEnforcement, reverseEnforcement } from "../moderation/enforcement.js";
import { fmtDate, iso, optionalPassword, parse, reasonField } from "./shared.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

const userStatus = (u: { banned: boolean; banExpires: Date | null; emailVerified: boolean }, restricted: boolean) => {
  if (u.banned && (!u.banExpires || u.banExpires > new Date())) return "Suspended";
  if (restricted) return "Restricted";
  if (!u.emailVerified) return "Pending verification";
  return "Active";
};

type UserRow = {
  id: string; name: string; email: string; role: string | null; banned: boolean;
  banExpires: Date | null; emailVerified: boolean; twoFactorEnabled: boolean;
  isAnonymous: boolean; createdAt: Date;
};

export async function userDtos(actor: AdminActor, users: UserRow[]) {
  const full = hasPermission(actor, "admin.users.read");
  const ids = users.map((u) => u.id);
  if (!ids.length) return [];
  const [profiles, submissions, evidence, reports, assignments, sessions] = await Promise.all([
    db.userProfile.findMany({ where: { userId: { in: ids } }, select: { userId: true, restricted: true, restrictionReason: true, handle: true } }),
    db.submission.groupBy({ by: ["contributorId"], where: { contributorId: { in: ids } }, _count: true }),
    db.skillEvidence.findMany({
      where: { submission: { contributorId: { in: ids } } },
      select: { submission: { select: { contributorId: true } } },
    }),
    db.contentReport.groupBy({ by: ["targetUserId"], where: { targetUserId: { in: ids } }, _count: true }),
    db.platformRoleAssignment.findMany({
      where: { userId: { in: ids }, revokedAt: null },
      include: { role: { select: { key: true, name: true } } },
    }),
    db.session.groupBy({ by: ["userId"], where: { userId: { in: ids } }, _max: { updatedAt: true } }),
  ]);
  return users.map((u) => {
    const profile = profiles.find((p) => p.userId === u.id);
    const roles = assignments.filter((a) => a.userId === u.id).map((a) => a.role.name);
    const roleLabel = roles.length
      ? roles.join(" / ")
      : u.role === "admin" ? "Super Admin (legacy)"
      : u.role === "reviewer" ? "Reviewer"
      : u.isAnonymous ? "Guest" : "Developer";
    const last = sessions.find((s) => s.userId === u.id)?._max.updatedAt;
    return {
      id: u.id,
      name: u.name,
      email: full ? u.email : null,
      role: roleLabel,
      platformRoles: assignments.filter((a) => a.userId === u.id).map((a) => a.role.key),
      registered: fmtDate(u.createdAt),
      registeredAt: iso(u.createdAt),
      status: userStatus(u, Boolean(profile?.restricted)),
      lastActive: last ? fmtDate(last) : "—",
      submissions: submissions.find((s) => s.contributorId === u.id)?._count ?? 0,
      evidence: evidence.filter((e) => e.submission.contributorId === u.id).length,
      reports: reports.find((r) => r.targetUserId === u.id)?._count ?? 0,
      restrictionReason: profile?.restricted ? profile.restrictionReason ?? undefined : undefined,
      ...(full ? { emailVerified: u.emailVerified, handle: profile?.handle ?? null } : {}),
      ...(hasPermission(actor, "admin.users.enforce") ? { twoFactorEnabled: u.twoFactorEnabled } : {}),
    };
  });
}

export async function overviewCounts() {
  const now = new Date();
  const d30 = new Date(now.getTime() - 30 * 86_400_000);
  const [
    users, newUsers, activeSessions, learners, paths, courses, lessons,
    projects, reviews, evidence, portfolios, jobs, applications, orgs,
    openReports, openCases, activeEnforcement, openIncidents, appeals, pendingVerifications,
  ] = await Promise.all([
    db.user.count({ where: { isAnonymous: false } }),
    db.user.count({ where: { isAnonymous: false, createdAt: { gte: d30 } } }),
    db.session.findMany({ where: { updatedAt: { gte: d30 } }, select: { userId: true }, distinct: ["userId"] }),
    db.enrollment.findMany({ select: { userId: true }, distinct: ["userId"] }),
    db.learningPath.count({ where: { editorialStatus: "PUBLISHED" } }),
    db.course.count(),
    db.topic.count({ where: { editorialStatus: "PUBLISHED" } }),
    db.project.count(),
    db.reviewRequest.count(),
    db.skillEvidence.count(),
    db.portfolio.count({ where: { status: "published", visibility: "public" } }),
    db.job.count({ where: { status: "PUBLISHED" } }),
    db.jobApplication.count({ where: { status: { notIn: ["DRAFT", "WITHDRAWN"] } } }),
    db.organization.count({ where: { status: "active" } }),
    db.contentReport.count({ where: { status: { in: ["open", "triaged"] } } }),
    db.moderationCase.count({ where: { status: { in: ["OPEN", "ASSIGNED", "INVESTIGATING", "ESCALATED", "APPEALED"] } } }),
    db.enforcementAction.count({ where: { status: "active", OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] } }),
    db.securityIncident.count({ where: { status: { in: ["open", "contained", "monitoring"] } } }),
    db.moderationAppeal.count({ where: { status: { in: ["submitted", "assigned", "investigating"] } } }),
    db.organization.count({ where: { verificationStatus: "pending" } }),
  ]);
  return {
    totalUsers: users, newUsers30d: newUsers, activeUsers30d: activeSessions.length,
    learners: learners.length, publishedPaths: paths, courses, publishedLessons: lessons,
    projects, reviewRequests: reviews, evidenceIssued: evidence,
    publishedPortfolios: portfolios, publishedJobs: jobs, applications,
    activeOrganizations: orgs, openReports, openCases, activeEnforcement,
    openIncidents, pendingAppeals: appeals, pendingVerifications,
    definitions: {
      totalUsers: "Non-anonymous accounts.",
      activeUsers30d: "Distinct users with a session updated in the last 30 days.",
      learners: "Distinct users enrolled in at least one path.",
      applications: "Non-draft, non-withdrawn job applications.",
    },
    generatedAt: now.toISOString(),
  };
}

router.get(`${A}/me`, ...guard("admin.dashboard.read"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  res.json({
    item: {
      userId: actor.userId, name: actor.name, email: actor.email,
      roles: actor.roles, permissions: actor.permissions,
      twoFactorEnabled: actor.twoFactorEnabled,
    },
  });
}));

router.get(`${A}/overview`, ...guard("admin.dashboard.read"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const counts = await overviewCounts();
  const limited = !hasAnyPermission(actor, ["admin.analytics.read", "admin.users.read"]);
  res.json({
    item: limited
      ? {
          openReports: counts.openReports, openCases: counts.openCases,
          pendingAppeals: counts.pendingAppeals, activeEnforcement: counts.activeEnforcement,
          generatedAt: counts.generatedAt, limited: true,
        }
      : counts,
  });
}));

router.get(`${A}/analytics`, ...guard("admin.analytics.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({
    days: z.coerce.number().int().min(7).max(90).default(30),
  }).passthrough(), req.query);
  const since = new Date(Date.now() - q.days * 86_400_000);
  const [counts, registrations, learning, submissions, reports, decisions] = await Promise.all([
    overviewCounts(),
    db.$queryRaw<Array<{ day: Date; n: bigint }>>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS n
      FROM "User" WHERE "createdAt" >= ${since} AND "isAnonymous" = false
      GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<Array<{ day: Date; n: bigint }>>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS n
      FROM "LearningActivity" WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<Array<{ day: Date; n: bigint }>>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS n
      FROM "Submission" WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
    db.contentReport.groupBy({ by: ["category"], where: { createdAt: { gte: since } }, _count: true }),
    db.moderationDecision.groupBy({ by: ["type"], where: { createdAt: { gte: since } }, _count: true }),
  ]);
  const series = (rows: Array<{ day: Date; n: bigint }>) =>
    rows.map((r) => ({ day: new Date(r.day).toISOString().slice(0, 10), count: Number(r.n) }));
  res.json({
    item: {
      counts, days: q.days, timezone: "UTC",
      registrationsByDay: series(registrations),
      learningActivityByDay: series(learning),
      submissionsByDay: series(submissions),
      reportsByCategory: reports.map((r) => ({ category: r.category, count: r._count })),
      decisionsByType: decisions.map((r) => ({ type: r.type, count: r._count })),
      definitions: "UTC day buckets over actual rows; no sampling, no fabricated metrics.",
    },
  });
}));

// ---- Users ----
router.get(`${A}/users`, ...guard("admin.users.read", "admin.users.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const q = parse(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(25),
    cursor: z.string().max(128).optional(),
    q: z.string().max(200).optional(),
    status: z.enum(["Active", "Restricted", "Suspended", "Pending verification"]).optional(),
    role: z.string().max(60).optional(),
    registeredAfter: z.string().max(40).optional(),
    registeredBefore: z.string().max(40).optional(),
    verified: z.enum(["true", "false"]).optional(),
  }).passthrough(), req.query);
  const full = hasPermission(actor, "admin.users.read");
  const where: Record<string, unknown> = { isAnonymous: false };
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: "insensitive" } },
      ...(full ? [{ email: { contains: q.q, mode: "insensitive" } }] : []),
      { id: q.q },
    ];
  }
  if (q.role) where.role = q.role;
  if (q.verified) where.emailVerified = q.verified === "true";
  if (q.registeredAfter || q.registeredBefore) {
    where.createdAt = {
      ...(q.registeredAfter ? { gte: new Date(q.registeredAfter) } : {}),
      ...(q.registeredBefore ? { lte: new Date(q.registeredBefore) } : {}),
    };
  }
  if (q.status === "Suspended") where.banned = true;
  if (q.status === "Pending verification") where.emailVerified = false;
  const rows = await db.user.findMany({
    where: where as never,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: q.limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
    select: {
      id: true, name: true, email: true, role: true, banned: true, banExpires: true,
      emailVerified: true, twoFactorEnabled: true, isAnonymous: true, createdAt: true,
    },
  });
  const page = rows.slice(0, q.limit);
  let items = await userDtos(actor, page);
  if (q.status) items = items.filter((i) => i.status === q.status);
  const total = await db.user.count({ where: where as never });
  res.json({ items, total, nextCursor: rows.length > q.limit ? page[page.length - 1]?.id ?? null : null });
}));

router.get(`${A}/users/:id`, ...guard("admin.users.read", "admin.users.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const id = String(req.params.id);
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true, name: true, email: true, role: true, banned: true, banReason: true,
      banExpires: true, emailVerified: true, twoFactorEnabled: true,
      isAnonymous: true, createdAt: true,
    },
  });
  if (!user) throw new NotFoundError("USER_NOT_FOUND", "User not found.");
  const [dto] = await userDtos(actor, [user]);
  const full = hasPermission(actor, "admin.users.read");
  const [enforcement, orgs, enrollments, applications, lifecycle] = await Promise.all([
    db.enforcementAction.findMany({
      where: { targetUserId: id }, orderBy: { createdAt: "desc" }, take: 20,
      select: { id: true, kind: true, status: true, reason: true, startsAt: true, expiresAt: true, caseId: true },
    }),
    full
      ? db.organizationMember.findMany({
          where: { userId: id, status: "active" }, take: 20,
          select: { role: true, organization: { select: { id: true, name: true, verificationStatus: true, status: true } } },
        })
      : Promise.resolve([]),
    db.enrollment.count({ where: { userId: id } }),
    full ? db.jobApplication.count({ where: { candidateId: id, status: { not: "DRAFT" } } }) : Promise.resolve(null),
    db.accountLifecycle.findUnique({ where: { userId: id }, select: { state: true } }),
  ]);
  res.json({
    item: {
      ...dto,
      banReason: full ? user.banReason : null,
      banExpires: iso(user.banExpires),
      lifecycleState: lifecycle?.state ?? "active",
      enrollments,
      applications,
      organizations: orgs.map((o) => ({ ...o.organization, memberRole: o.role })),
      enforcement: enforcement.map((e) => ({ ...e, startsAt: iso(e.startsAt), expiresAt: iso(e.expiresAt) })),
    },
  });
}));

const enforceBody = z.object({
  kind: z.enum(["WARNING", "RESTRICT_MESSAGING", "RESTRICT_CONTENT", "RESTRICT_PROFILE", "RESTRICT_JOB_POSTING", "SUSPEND_TEMP"]),
  reason: reasonField,
  durationDays: z.number().int().min(1).max(365).optional(),
  caseId: z.string().max(128).optional(),
  policyRef: z.string().max(40).optional(),
  idempotencyKey: z.string().min(8).max(200).optional(),
  currentPassword: optionalPassword,
}).strict();

router.post(`${A}/users/:id/enforcement`, ...guard("admin.users.enforce", "admin.users.suspend_temp"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(enforceBody, req.body);
  const targetId = String(req.params.id);
  if (targetId === actor.userId) throw new ForbiddenError("SELF_ENFORCEMENT", "You cannot enforce against your own account.");
  const moderatorOnly = !hasPermission(actor, "admin.users.enforce");
  if (moderatorOnly) {
    if (!body.caseId) throw new ForbiddenError("CASE_REQUIRED", "Moderator enforcement must be bound to a moderation case.");
    const kase = await db.moderationCase.findUnique({ where: { id: body.caseId }, select: { subjectUserId: true } });
    if (!kase || kase.subjectUserId !== targetId) {
      throw new ForbiddenError("CASE_SUBJECT_MISMATCH", "The case subject does not match this user.");
    }
  }
  if (body.kind === "SUSPEND_TEMP") await assertRecentAuth(req, body.currentPassword);
  const result = await db.$transaction(async (tx) =>
    applyEnforcement(tx, {
      kind: body.kind, target: { userId: targetId }, reason: body.reason,
      policyRef: body.policyRef, durationDays: body.durationDays,
      caseId: body.caseId, appliedById: actor.userId, actorRole: actor.roles[0] ?? null,
      requestId: req.requestId, ip: req.ip, idempotencyKey: body.idempotencyKey,
    }),
  );
  if (body.kind === "SUSPEND_TEMP") {
    const { disconnectUserSockets } = await import("../messaging/events.js");
    disconnectUserSockets(targetId);
  }
  res.status(result.idempotent ? 200 : 201).json({
    item: { id: result.action.id, kind: result.action.kind, status: result.action.status, expiresAt: iso(result.action.expiresAt) },
    idempotent: result.idempotent,
  });
}));

router.post(`${A}/enforcement/:id/reverse`, ...guard("admin.users.restore", "admin.content.remove", "admin.appeals.decide"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ reason: reasonField, currentPassword: optionalPassword }).strict(), req.body);
  await assertRecentAuth(req, body.currentPassword);
  const updated = await db.$transaction(async (tx) =>
    reverseEnforcement(tx, String(req.params.id), {
      reversedById: actor.userId, actorRole: actor.roles[0] ?? null,
      reason: body.reason, requestId: req.requestId, ip: req.ip, status: "restored",
    }),
  );
  res.json({ item: { id: updated.id, status: updated.status } });
}));

router.post(`${A}/users/:id/sessions/revoke`, ...guard("admin.users.sessions.revoke"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ reason: reasonField }).strict(), req.body);
  const targetId = String(req.params.id);
  const count = await db.$transaction(async (tx) => {
    const deleted = await tx.session.deleteMany({ where: { userId: targetId } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.users.sessions.revoked", targetType: "user", targetId,
      reason: body.reason, after: { sessionsRevoked: deleted.count },
      requestId: req.requestId, ip: req.ip,
    });
    return deleted.count;
  });
  const { disconnectUserSockets } = await import("../messaging/events.js");
  disconnectUserSockets(targetId);
  res.json({ ok: true, sessionsRevoked: count });
}));

// ---- Organizations oversight ----
export async function organizationDtos(actor: AdminActor, limit = 50) {
  const rows = await db.organization.findMany({
    orderBy: { createdAt: "desc" }, take: limit,
    include: { _count: { select: { members: true, jobs: true } }, createdBy: { select: { name: true } } },
  });
  const full = hasPermission(actor, "admin.organizations.read");
  const reportCounts = await db.contentReport.groupBy({
    by: ["targetOrganizationId"],
    where: { targetOrganizationId: { in: rows.map((o) => o.id) } },
    _count: true,
  });
  return rows.map((o) => ({
    id: o.id, name: o.name, slug: o.slug, type: "Hiring" as const,
    members: o._count.members, jobs: o._count.jobs,
    status: o.status === "suspended" ? "Suspended" : o.verificationStatus === "verified" ? "Verified" : "Pending",
    verificationStatus: o.verificationStatus, orgStatus: o.status,
    created: fmtDate(o.createdAt), owner: full ? o.createdBy?.name ?? "—" : "—",
    reports: reportCounts.find((r) => r.targetOrganizationId === o.id)?._count ?? 0,
    risk: (reportCounts.find((r) => r.targetOrganizationId === o.id)?._count ?? 0) >= 5 ? "High" : "Low",
    isDemo: o.isDemo,
  }));
}

router.get(`${A}/organizations`, ...guard("admin.organizations.read", "admin.organizations.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const q = parse(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(25),
    q: z.string().max(200).optional(),
  }).passthrough(), req.query);
  let items = await organizationDtos(actor, 100);
  if (q.q) items = items.filter((o) => o.name.toLowerCase().includes(q.q!.toLowerCase()));
  res.json({ items: items.slice(0, q.limit), total: items.length });
}));

router.get(`${A}/organizations/:id`, ...guard("admin.organizations.read", "admin.organizations.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const id = String(req.params.id);
  const org = await db.organization.findUnique({
    where: { id },
    include: { _count: { select: { members: true, jobs: true } }, createdBy: { select: { name: true } } },
  });
  if (!org) throw new NotFoundError("ORG_NOT_FOUND", "Organization not found.");
  const full = hasPermission(actor, "admin.organizations.read");
  const [members, jobs, reports, enforcement] = await Promise.all([
    full
      ? db.organizationMember.findMany({
          where: { organizationId: id, status: "active" }, take: 50,
          select: { role: true, user: { select: { id: true, name: true } } },
        })
      : Promise.resolve([]),
    db.job.findMany({
      where: { organizationId: id }, orderBy: { createdAt: "desc" }, take: 20,
      select: { id: true, title: true, status: true, createdAt: true, _count: { select: { applications: true } } },
    }),
    db.contentReport.count({ where: { targetOrganizationId: id } }),
    db.enforcementAction.findMany({
      where: { targetOrganizationId: id }, orderBy: { createdAt: "desc" }, take: 10,
      select: { id: true, kind: true, status: true, reason: true, createdAt: true },
    }),
  ]);
  res.json({
    item: {
      id: org.id, name: org.name, slug: org.slug, description: org.description,
      industry: org.industry, verificationStatus: org.verificationStatus,
      status: org.status, isDemo: org.isDemo, created: fmtDate(org.createdAt),
      owner: full ? org.createdBy?.name ?? "—" : "—",
      members: members.map((m) => ({ userId: m.user.id, name: m.user.name, role: m.role })),
      memberCount: org._count.members, jobCount: org._count.jobs,
      jobs: jobs.map((j) => ({ id: j.id, title: j.title, status: j.status, applications: j._count.applications, created: fmtDate(j.createdAt) })),
      reports,
      enforcement: enforcement.map((e) => ({ ...e, createdAt: iso(e.createdAt) })),
    },
  });
}));

// ---- Roles / permissions / assignments ----
router.get(`${A}/permissions`, ...guard("admin.permissions.read", "admin.roles.read"), asyncHandler(async (_req, res) => {
  const rows = await db.platformPermission.findMany({ orderBy: [{ namespace: "asc" }, { key: "asc" }] });
  res.json({
    items: PERMISSIONS.map((key) => {
      const row = rows.find((r) => r.key === key);
      return {
        key, namespace: key.split(".").slice(0, 2).join("."),
        description: row?.description ?? "",
        privileged: PRIVILEGED_PERMISSIONS.has(key),
      };
    }),
    matrix: MATRIX_ROWS.map((row) => ({ capability: row, levels: MATRIX[row] })),
    roles: SYSTEM_ROLES.map((key) => ({ key, ...ROLE_META[key] })),
  });
}));

export async function roleDtos() {
  const roles = await db.platformRole.findMany({
    orderBy: [{ isSystem: "desc" }, { key: "asc" }],
    include: {
      permissions: { include: { permission: { select: { key: true } } } },
      _count: { select: { assignments: { where: { revokedAt: null } } } },
    },
  });
  const legacyAdmins = await db.user.count({ where: { role: "admin" } });
  return roles.map((r) => ({
    id: r.id, key: r.key, name: r.name, description: r.description,
    system: r.isSystem, privileged: r.isPrivileged, version: r.version,
    members: r._count.assignments + (r.key === "SUPER_ADMIN" ? legacyAdmins : 0),
    permissions: r.permissions.map((p) => p.permission.key).sort(),
  }));
}

router.get(`${A}/roles`, ...guard("admin.roles.read"), asyncHandler(async (_req, res) => {
  res.json({ items: await roleDtos() });
}));

const roleBody = z.object({
  key: z.string().regex(/^[A-Z][A-Z0-9_]{2,40}$/).optional(),
  name: z.string().trim().min(2).max(80),
  description: z.string().max(500).default(""),
  permissions: z.array(z.enum(PERMISSIONS)).max(60),
  reason: reasonField,
  currentPassword: optionalPassword,
}).strict();

router.post(`${A}/roles`, ...guard("admin.roles.manage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(roleBody, req.body);
  await assertHighRisk(req, body.currentPassword);
  const excess = body.permissions.filter((p) => !hasPermission(actor, p));
  if (excess.length) throw new ForbiddenError("ROLE_ESCALATION", `Role would exceed your permissions: ${excess.join(", ")}`);
  const privileged = body.permissions.filter((p) => PRIVILEGED_PERMISSIONS.has(p));
  if (privileged.length && !actor.isSuper) {
    throw new ForbiddenError("ROLE_ESCALATION", "Only a super admin can create roles with privileged permissions.");
  }
  const key = body.key ?? body.name.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 40);
  if ((SYSTEM_ROLES as readonly string[]).includes(key)) {
    throw new ConflictError("ROLE_KEY_RESERVED", "System role keys are reserved.");
  }
  try {
    const role = await db.$transaction(async (tx) => {
      const created = await tx.platformRole.create({
        data: {
          key, name: body.name, description: body.description,
          isSystem: false, isPrivileged: privileged.length > 0, createdById: actor.userId,
        },
      });
      const perms = await tx.platformPermission.findMany({ where: { key: { in: body.permissions } } });
      await tx.platformRolePermission.createMany({
        data: perms.map((p) => ({ roleId: created.id, permissionId: p.id })),
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.roles.created", targetType: "platform_role", targetId: created.id,
        reason: body.reason, after: { key, permissions: body.permissions },
        requestId: req.requestId, ip: req.ip,
      });
      return created;
    });
    invalidateActorCache();
    res.status(201).json({ item: { id: role.id, key: role.key, name: role.name } });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("ROLE_KEY_TAKEN", "A role with this key already exists.");
    throw err;
  }
}));

router.patch(`${A}/roles/:id`, ...guard("admin.roles.manage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().max(500).optional(),
    permissions: z.array(z.enum(PERMISSIONS)).max(60).optional(),
    version: z.number().int().min(1),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const role = await db.platformRole.findUnique({
    where: { id: String(req.params.id) },
    include: { permissions: { include: { permission: { select: { key: true } } } } },
  });
  if (!role) throw new NotFoundError("ROLE_NOT_FOUND", "Role not found.");
  if (role.version !== body.version) throw new ConflictError("VERSION_CONFLICT", "Role changed since you loaded it; reload and retry.");
  if (body.permissions) {
    const excess = body.permissions.filter((p) => !hasPermission(actor, p));
    if (excess.length) throw new ForbiddenError("ROLE_ESCALATION", `Role would exceed your permissions: ${excess.join(", ")}`);
    if (role.key === "SUPER_ADMIN") {
      for (const core of ["admin.roles.manage", "admin.permissions.manage", "admin.audit.read"] as Permission[]) {
        if (!body.permissions.includes(core)) {
          throw new ForbiddenError("SUPER_ADMIN_CORE", `SUPER_ADMIN must retain ${core}.`);
        }
      }
    }
  }
  const before = role.permissions.map((p) => p.permission.key).sort();
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.platformRole.update({
      where: { id: role.id },
      data: {
        ...(body.name ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        version: { increment: 1 },
      },
    });
    if (body.permissions) {
      await tx.platformRolePermission.deleteMany({ where: { roleId: role.id } });
      const perms = await tx.platformPermission.findMany({ where: { key: { in: body.permissions } } });
      await tx.platformRolePermission.createMany({
        data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })),
      });
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.roles.updated", targetType: "platform_role", targetId: role.id,
      reason: body.reason, before: { permissions: before },
      after: { permissions: body.permissions ?? before },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  invalidateActorCache();
  res.json({ item: { id: updated.id, key: updated.key, version: updated.version } });
}));

export async function assignmentDtos(limit = 50, includeRevoked = false) {
  const rows = await db.platformRoleAssignment.findMany({
    where: includeRevoked ? {} : { revokedAt: null },
    orderBy: { createdAt: "desc" }, take: limit,
    include: {
      user: { select: { id: true, name: true, email: true } },
      role: { select: { key: true, name: true } },
      grantedBy: { select: { name: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id, userId: r.userId, adminName: r.user.name, email: r.user.email,
    roleId: r.role.key, roleName: r.role.name, scope: r.scope,
    assignedAt: fmtDate(r.createdAt), assignedBy: r.grantedBy?.name ?? "Provisioning",
    expiresAt: iso(r.expiresAt), revokedAt: iso(r.revokedAt), reason: r.reason,
  }));
}

router.get(`${A}/role-assignments`, ...guard("admin.roles.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    includeRevoked: z.enum(["true", "false"]).default("false"),
  }).passthrough(), req.query);
  res.json({ items: await assignmentDtos(q.limit, q.includeRevoked === "true") });
}));

router.post(`${A}/role-assignments`, ...guard("admin.roles.manage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    userId: z.string().max(128).optional(),
    email: z.string().email().max(200).optional(),
    roleKey: z.string().max(60),
    reason: reasonField,
    expiresAt: z.string().max(40).optional(),
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const role = await db.platformRole.findUnique({ where: { key: body.roleKey } });
  if (!role) throw new NotFoundError("ROLE_NOT_FOUND", "Role not found.");
  const target = body.userId
    ? await db.user.findUnique({ where: { id: body.userId }, select: { id: true, isAnonymous: true } })
    : body.email
      ? await db.user.findUnique({ where: { email: body.email.toLowerCase() }, select: { id: true, isAnonymous: true } })
      : null;
  if (!target) throw new NotFoundError("USER_NOT_FOUND", "Target user not found. The user must register first; there is no public admin signup.");
  if (target.isAnonymous) throw new ForbiddenError("GUEST_NOT_ELIGIBLE", "Guest accounts cannot hold platform roles.");
  if (target.id === actor.userId && role.isPrivileged) {
    throw new ForbiddenError("SELF_PRIVILEGE", "You cannot grant yourself a privileged role.");
  }
  const existing = await db.platformRoleAssignment.findFirst({
    where: { userId: target.id, roleId: role.id, revokedAt: null },
  });
  if (existing) throw new ConflictError("ALREADY_ASSIGNED", "User already holds this role.");
  const assignment = await db.$transaction(async (tx) => {
    const created = await tx.platformRoleAssignment.create({
      data: {
        userId: target.id, roleId: role.id, reason: body.reason,
        grantedById: actor.userId,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.roles.assigned", targetType: "user", targetId: target.id,
      reason: body.reason, after: { role: role.key, expiresAt: created.expiresAt },
      requestId: req.requestId, ip: req.ip,
    });
    return created;
  });
  invalidateActorCache(target.id);
  res.status(201).json({ item: { id: assignment.id, userId: target.id, roleKey: role.key } });
}));

router.post(`${A}/role-assignments/:id/revoke`, ...guard("admin.roles.manage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ reason: reasonField, currentPassword: optionalPassword }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const assignment = await db.platformRoleAssignment.findUnique({
    where: { id: String(req.params.id) },
    include: { role: { select: { key: true } } },
  });
  if (!assignment) throw new NotFoundError("ASSIGNMENT_NOT_FOUND", "Assignment not found.");
  if (assignment.revokedAt) throw new ConflictError("ALREADY_REVOKED", "Assignment already revoked.");
  if (assignment.role.key === "SUPER_ADMIN") {
    const [activeSupers, legacyAdmins] = await Promise.all([
      db.platformRoleAssignment.count({ where: { revokedAt: null, role: { key: "SUPER_ADMIN" } } }),
      db.user.count({ where: { role: "admin" } }),
    ]);
    if (activeSupers + legacyAdmins <= 1) {
      throw new ForbiddenError("FINAL_SUPER_ADMIN", "The final super admin cannot be revoked. Provision another super admin first.");
    }
  }
  await db.$transaction(async (tx) => {
    await tx.platformRoleAssignment.update({
      where: { id: assignment.id },
      data: { revokedAt: new Date(), revokedById: actor.userId, revokeReason: body.reason },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.roles.revoked", targetType: "user", targetId: assignment.userId,
      reason: body.reason, before: { role: assignment.role.key },
      requestId: req.requestId, ip: req.ip,
    });
  });
  invalidateActorCache(assignment.userId);
  res.json({ ok: true });
}));

// ---- Content / engineering / hiring read models ----
export async function contentDtos(limit = 50) {
  const [paths, courses, topics, resources] = await Promise.all([
    db.learningPath.findMany({ orderBy: { updatedAt: "desc" }, take: limit, select: { id: true, title: true, editorialStatus: true, updatedAt: true, _count: { select: { enrollments: true } } } }),
    db.course.findMany({ orderBy: { updatedAt: "desc" }, take: limit, select: { id: true, title: true, editorialStatus: true, updatedAt: true } }),
    db.topic.findMany({ orderBy: { updatedAt: "desc" }, take: limit, select: { id: true, title: true, editorialStatus: true, updatedAt: true } }),
    db.resource.findMany({ orderBy: { updatedAt: "desc" }, take: limit, select: { id: true, title: true, visibility: true, updatedAt: true } }),
  ]);
  const label = (s: string) => s === "PUBLISHED" ? "Published" : s === "IN_REVIEW" ? "In Review" : s === "CHANGES_REQUESTED" ? "Changes Requested" : s === "ARCHIVED" ? "Hidden" : "Draft";
  const ids = [...paths, ...courses, ...topics, ...resources].map((x) => x.id);
  const removals = ids.length ? await db.enforcementAction.findMany({
    where: { kind: "CONTENT_REMOVAL", status: "active", OR: [
      { targetPathId: { in: ids } }, { targetTopicId: { in: ids } }, { targetResourceId: { in: ids } },
    ] },
    select: { id: true, targetPathId: true, targetTopicId: true, targetResourceId: true },
  }) : [];
  const removalBy = new Map(removals.map((r) => [r.targetPathId ?? r.targetTopicId ?? r.targetResourceId, r.id]));
  const withRemoval = <T extends { id: string }>(row: T) => ({ ...row, enforcementId: removalBy.get(row.id) ?? null });
  return [
    ...paths.map((p) => withRemoval({ id: p.id, title: p.title, kind: "Learning path", author: "Curriculum team", status: label(p.editorialStatus), learners: p._count.enrollments, updated: fmtDate(p.updatedAt), reports: 0, targetType: "learning_path" })),
    ...courses.map((c) => withRemoval({ id: c.id, title: c.title, kind: "Course", author: "Curriculum team", status: label(c.editorialStatus), learners: 0, updated: fmtDate(c.updatedAt), reports: 0, targetType: "course" })),
    ...topics.map((t) => withRemoval({ id: t.id, title: t.title, kind: "Lesson", author: "Curriculum team", status: label(t.editorialStatus), learners: 0, updated: fmtDate(t.updatedAt), reports: 0, targetType: "learning_topic" })),
    ...resources.map((r) => withRemoval({ id: r.id, title: r.title, kind: "Resource", author: "Curated", status: r.visibility === "public" ? "Published" : "Hidden", learners: 0, updated: fmtDate(r.updatedAt), reports: 0, targetType: "resource" })),
  ];
}

// Direct content removal (P30 content view): high-risk, MFA + recent auth,
// adapter-backed and reversible via enforcement reversal. Case decisions
// remain the normal path; this is the same enforcement engine.
router.post(`${A}/content/removal`, ...guard("admin.content.remove"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    targetType: z.enum(["job", "portfolio", "resource", "project", "learning_topic", "learning_path", "organization"]),
    targetId: z.string().min(1).max(100),
    reason: reasonField,
    currentPassword: optionalPassword,
  }), req.body);
  await assertHighRisk(req, body.currentPassword);
  const target = {
    job: { jobId: body.targetId }, portfolio: { portfolioId: body.targetId },
    resource: { resourceId: body.targetId }, project: { projectId: body.targetId },
    learning_topic: { topicId: body.targetId }, learning_path: { pathId: body.targetId },
    organization: { organizationId: body.targetId },
  }[body.targetType];
  const result = await db.$transaction((tx) => applyEnforcement(tx, {
    kind: "CONTENT_REMOVAL", target, reason: body.reason,
    appliedById: actor.userId, actorRole: actor.roles[0] ?? null,
    requestId: req.requestId, ip: req.ip,
  }));
  res.status(201).json({ item: { enforcementId: result.action.id, status: result.action.status } });
}));

// Evidence revocation (B03 orchestration): share links stop validating,
// owner notified, appealable via moderation appeal on the enforcement-free
// audit record. High-risk: MFA + recent auth.
router.post(`${A}/evidence/:id/revoke`, ...guard("admin.content.remove"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ reason: reasonField, currentPassword: optionalPassword }), req.body);
  await assertHighRisk(req, body.currentPassword);
  const evidence = await db.skillEvidence.findUnique({
    where: { id: String(req.params.id) },
    select: { id: true, shareRevoked: true, visibility: true, submission: { select: { contributorId: true } } },
  });
  if (!evidence) throw new NotFoundError("EVIDENCE_NOT_FOUND", "Evidence not found.");
  await db.$transaction(async (tx) => {
    await tx.skillEvidence.update({
      where: { id: evidence.id },
      data: { shareRevoked: true, visibility: "private" },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.evidence.revoked", targetType: "evidence", targetId: evidence.id,
      reason: body.reason,
      before: { shareRevoked: evidence.shareRevoked, visibility: evidence.visibility },
      after: { shareRevoked: true, visibility: "private" },
      requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ item: { id: evidence.id, revoked: true } });
}));

router.get(`${A}/content`, ...guard("admin.content.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) }).passthrough(), req.query);
  res.json({ items: await contentDtos(q.limit) });
}));

export async function engineeringDtos() {
  const [submissions, evidence, reviewers] = await Promise.all([
    db.submission.findMany({
      orderBy: { createdAt: "desc" }, take: 50,
      select: {
        id: true, status: true, createdAt: true, criteria: true,
        contributor: { select: { name: true } },
        reviewer: { select: { name: true } },
        task: { select: { id: true, title: true } },
      },
    }),
    db.skillEvidence.findMany({
      orderBy: { createdAt: "desc" }, take: 50,
      select: {
        id: true, visibility: true, shareRevoked: true, createdAt: true,
        submission: {
          select: {
            contributor: { select: { name: true } },
            task: { select: { title: true } },
          },
        },
      },
    }),
    db.reviewAssignment.groupBy({ by: ["reviewerId"], where: { status: "ACTIVE" }, _count: true }),
  ]);
  const reviewerUsers = reviewers.length
    ? await db.user.findMany({ where: { id: { in: reviewers.map((r) => r.reviewerId) } }, select: { id: true, name: true } })
    : [];
  return {
    submissions: submissions.map((s) => ({
      id: s.id, task: s.task ? `${s.task.id} · ${s.task.title}` : "Project submission",
      contributor: s.contributor.name, status: s.status,
      reviewer: s.reviewer?.name ?? "Unassigned", waiting: fmtDate(s.createdAt),
      criteria: s.criteria.length ? `${s.criteria.filter(Boolean).length}/${s.criteria.length}` : "—",
    })),
    evidence: evidence.map((e) => ({
      id: e.id, title: e.submission.task?.title ?? "Skill evidence",
      owner: e.submission.contributor.name,
      status: e.shareRevoked ? "Revoked" : "Valid",
      issued: fmtDate(e.createdAt),
    })),
    reviewers: reviewers.map((r) => ({
      name: reviewerUsers.find((u) => u.id === r.reviewerId)?.name ?? "Reviewer",
      active: r._count, capacity: 5, completed30d: 0, medianHours: 0,
    })),
  };
}

router.get(`${A}/engineering`, ...guard("admin.content.read"), asyncHandler(async (_req, res) => {
  res.json({ item: await engineeringDtos() });
}));

export async function hiringDtos() {
  const [orgs, jobs] = await Promise.all([
    db.organization.findMany({
      orderBy: { createdAt: "desc" }, take: 50,
      include: { _count: { select: { jobs: true } } },
    }),
    db.job.findMany({
      orderBy: { createdAt: "desc" }, take: 50,
      select: {
        id: true, title: true, status: true, createdAt: true, organizationId: true,
        organization: { select: { name: true } },
        _count: { select: { applications: true } },
      },
    }),
  ]);
  const appsByOrg = new Map<string, number>();
  for (const j of jobs) appsByOrg.set(j.organizationId, (appsByOrg.get(j.organizationId) ?? 0) + j._count.applications);
  return {
    employers: orgs.map((o) => ({
      id: o.id, name: o.name, jobs: o._count.jobs,
      applications: appsByOrg.get(o.id) ?? 0, hires: 0,
      status: o.status === "suspended" ? "Suspended" : o.verificationStatus === "verified" ? "Verified" : "Pending",
    })),
    listings: jobs.map((j) => ({
      id: j.id, title: j.title, company: j.organization.name,
      status: j.status === "PUBLISHED" ? "Published" : j.status === "PAUSED" ? "Paused" : "Closed",
      applications: j._count.applications, reports: 0, posted: fmtDate(j.createdAt),
    })),
  };
}

router.get(`${A}/hiring`, ...guard("admin.organizations.read", "admin.organizations.read_limited"), asyncHandler(async (_req, res) => {
  res.json({ item: await hiringDtos() });
}));

export async function securityEventDtos(limit = 50) {
  const rows = await db.securityEvent.findMany({
    orderBy: { createdAt: "desc" }, take: limit,
    select: { id: true, type: true, ipMasked: true, createdAt: true, userId: true, user: { select: { email: true } } },
  });
  return rows.map((r) => ({
    id: r.id, at: fmtDate(r.createdAt), type: r.type,
    severity: /two_factor_disabled|password_changed|deletion/.test(r.type) ? "medium" : "low",
    subject: r.user.email, userId: r.userId, detail: "Recorded by B08 security activity (masked).",
    ip: r.ipMasked ?? "—", status: "acknowledged",
  }));
}

router.get(`${A}/security-events`, ...guard("admin.security_events.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) }).passthrough(), req.query);
  res.json({ items: await securityEventDtos(q.limit) });
}));

router.get(`${A}/verifications`, ...guard("admin.organizations.read"), asyncHandler(async (_req, res) => {
  const rows = await db.organization.findMany({
    where: { verificationStatus: "pending" }, orderBy: { createdAt: "asc" }, take: 50,
    select: { id: true, name: true, verificationStatus: true, createdAt: true },
  });
  res.json({ items: rows.map((r) => ({ ...r, createdAt: iso(r.createdAt) })) });
}));

export { assertPermission };
