// B10 operations API: health, allowlisted jobs, dual-control approvals,
// admin exports, support queue, and the P30 bootstrap aggregate (bounded,
// permission-filtered sections; unavailable areas labelled, never faked).
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError,
} from "../../shared/errors.js";
import {
  actorOf, assertHighRisk, hasAnyPermission, hasPermission,
  invalidateActorCache, requirePermission, withAdminActor,
  MATRIX, MATRIX_ROWS, type Permission,
} from "../authorization/core.js";
import { audit } from "../audit/core.js";
import {
  assignmentDtos, contentDtos, engineeringDtos, hiringDtos, organizationDtos,
  overviewCounts, roleDtos, securityEventDtos, userDtos,
} from "../admin/routes.js";
import { fmtDate, iso, optionalPassword, paramsHash, parse, reasonField } from "../admin/shared.js";
import { applyEnforcement } from "../moderation/enforcement.js";
import { appealDto, caseDto } from "../moderation/routes.js";
import { systemHealth } from "./health.js";
import { JOB_DEFS, runJob } from "./jobs.js";
import { EXPORT_KINDS, generateAdminExport, readAdminExportFile } from "./exports.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

// ---- Health ----
router.get(`${A}/health`, ...guard("admin.health.read"), asyncHandler(async (_req, res) => {
  res.json({ item: await systemHealth() });
}));

// ---- Jobs ----
export async function jobDtos() {
  const runs = await db.operationsJobRun.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  const latest = new Map<string, (typeof runs)[number]>();
  for (const run of runs) if (!latest.has(run.jobKey)) latest.set(run.jobKey, run);
  return {
    definitions: JOB_DEFS.map((d) => ({ key: d.key, name: d.name, queue: d.queue, description: d.description })),
    runs: runs.map((r) => ({
      id: r.id, name: r.jobKey, queue: JOB_DEFS.find((d) => d.key === r.jobKey)?.queue ?? "operations",
      status: r.status === "completed" ? "Completed" : r.status === "failed" ? "Failed" : "Running",
      statusKey: r.status, attempts: r.attempts,
      startedAt: fmtDate(r.startedAt),
      duration: r.finishedAt ? `${Math.max(0, Math.round((r.finishedAt.getTime() - r.startedAt.getTime()) / 1000))}s` : "—",
      error: r.errorCode ?? undefined, summary: r.summary,
    })),
    worker: "unavailable — operator-processed (no background worker deployed)",
  };
}

router.get(`${A}/jobs`, ...guard("admin.jobs.read"), asyncHandler(async (_req, res) => {
  res.json({ item: await jobDtos() });
}));

router.post(`${A}/jobs/:key/run`, ...guard("admin.jobs.run"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const run = await runJob(String(req.params.key), { triggeredById: actor.userId, trigger: "manual" });
  res.json({ item: { id: run.id, jobKey: run.jobKey, status: run.status, summary: run.summary, errorCode: run.errorCode } });
}));

router.post(`${A}/jobs/runs/:id/retry`, ...guard("admin.jobs.run"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const previous = await db.operationsJobRun.findUnique({ where: { id: String(req.params.id) } });
  if (!previous) throw new NotFoundError("RUN_NOT_FOUND", "Job run not found.");
  const run = await runJob(previous.jobKey, {
    triggeredById: actor.userId, trigger: "retry", attempts: previous.attempts + 1,
  });
  res.json({ item: { id: run.id, jobKey: run.jobKey, status: run.status, attempts: run.attempts } });
}));

// Legacy stub shape
router.post(`${A}/jobs/:id/decision`, ...guard("admin.jobs.run"), asyncHandler(async (_req, res) => {
  res.status(409).json({
    success: false, error: "USE_JOB_RUN",
    message: "Run allowlisted processors via POST /api/v1/admin/jobs/:key/run.",
  });
}));

// ---- High-risk approvals (dual control) ----
const APPROVAL_KINDS = [
  "permanent_suspension", "privileged_role", "platform_config", "admin_export", "retention_change",
] as const;

router.get(`${A}/approvals`, ...guard("admin.approvals.request", "admin.approvals.decide"), asyncHandler(async (req, res) => {
  const q = parse(z.object({ status: z.string().max(40).optional() }).passthrough(), req.query);
  const rows = await db.highRiskApproval.findMany({
    where: q.status ? { status: q.status } : {},
    orderBy: { createdAt: "desc" }, take: 50,
    include: { requestedBy: { select: { name: true } } },
  });
  res.json({
    items: rows.map((r) => ({
      id: r.id, kind: r.kind, status: r.status, params: r.params,
      requestedBy: r.requestedBy.name, requestedById: r.requestedById,
      approverId: r.approverId, expiresAt: iso(r.expiresAt),
      executedAt: iso(r.executedAt), createdAt: iso(r.createdAt),
    })),
  });
}));

router.post(`${A}/approvals`, ...guard("admin.approvals.request"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    kind: z.enum(APPROVAL_KINDS),
    params: z.record(z.string(), z.unknown()),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const params = { ...body.params, reason: body.reason };
  const approval = await db.$transaction(async (tx) => {
    const created = await tx.highRiskApproval.create({
      data: {
        kind: body.kind, params: params as never,
        paramsHash: paramsHash(params),
        requestedById: actor.userId,
        expiresAt: new Date(Date.now() + 7 * 86_400_000),
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.approvals.requested", targetType: "approval", targetId: created.id,
      reason: body.reason, after: { kind: body.kind },
      requestId: req.requestId, ip: req.ip,
    });
    return created;
  });
  res.status(201).json({ item: { id: approval.id, kind: approval.kind, status: approval.status, expiresAt: iso(approval.expiresAt) } });
}));

async function executeApproval(
  approval: { id: string; kind: string; params: unknown; requestedById: string },
  actor: ReturnType<typeof actorOf>,
  req: { requestId: string; ip?: string },
): Promise<Record<string, unknown>> {
  const params = approval.params as Record<string, unknown>;
  switch (approval.kind) {
    case "permanent_suspension": {
      const targetUserId = String(params.targetUserId ?? "");
      if (!targetUserId) throw new ValidationError("TARGET_REQUIRED", "params.targetUserId is required.");
      return db.$transaction(async (tx) => {
        const { action } = await applyEnforcement(tx, {
          kind: "SUSPEND_PERMANENT",
          target: { userId: targetUserId },
          reason: String(params.reason ?? "Permanent suspension (approved)."),
          policyRef: Array.isArray(params.policyRefs) ? String(params.policyRefs[0] ?? "") : undefined,
          caseId: params.caseId ? String(params.caseId) : undefined,
          decisionId: params.decisionId ? String(params.decisionId) : undefined,
          appliedById: actor.userId, actorRole: actor.roles[0] ?? null,
          requestId: req.requestId, ip: req.ip,
          idempotencyKey: `approval:${approval.id}`,
        });
        if (params.decisionId) {
          await tx.moderationDecision.update({
            where: { id: String(params.decisionId) },
            data: { status: "executed", executedAt: new Date() },
          }).catch(() => {});
        }
        const { disconnectUserSockets } = await import("../messaging/events.js");
        disconnectUserSockets(targetUserId);
        return { enforcementId: action.id };
      });
    }
    case "privileged_role": {
      const userId = String(params.userId ?? "");
      const roleKey = String(params.roleKey ?? "");
      const role = await db.platformRole.findUnique({ where: { key: roleKey } });
      if (!role || !userId) throw new ValidationError("INVALID_PARAMS", "params.userId and params.roleKey are required.");
      return db.$transaction(async (tx) => {
        const existing = await tx.platformRoleAssignment.findFirst({
          where: { userId, roleId: role.id, revokedAt: null },
        });
        if (existing) return { assignmentId: existing.id, alreadyAssigned: true };
        const created = await tx.platformRoleAssignment.create({
          data: {
            userId, roleId: role.id, reason: String(params.reason ?? "Approved privileged role."),
            grantedById: actor.userId,
          },
        });
        await audit(tx, {
          actorId: actor.userId, actorRole: actor.roles[0] ?? null,
          action: "admin.roles.assigned", targetType: "user", targetId: userId,
          reason: String(params.reason ?? ""), after: { role: roleKey, viaApproval: approval.id },
          requestId: req.requestId, ip: req.ip,
        });
        invalidateActorCache(userId);
        return { assignmentId: created.id };
      });
    }
    case "admin_export": {
      const exportId = String(params.exportId ?? "");
      if (!exportId) throw new ValidationError("INVALID_PARAMS", "params.exportId is required.");
      await db.adminExportRequest.update({
        where: { id: exportId }, data: { status: "approved", approvalId: approval.id },
      });
      await generateAdminExport(exportId);
      const row = await db.adminExportRequest.findUnique({ where: { id: exportId } });
      return { exportId, status: row?.status, rowCount: row?.rowCount };
    }
    case "platform_config":
    case "retention_change": {
      // Config/retention changes execute through their own typed endpoints;
      // approval here is the dual-control record. Params are immutable.
      return { recorded: true, note: "Apply via the typed config endpoint; approval recorded." };
    }
    default:
      throw new ValidationError("INVALID_KIND", `Unknown approval kind ${approval.kind}.`);
  }
}

router.post(`${A}/approvals/:id/decide`, ...guard("admin.approvals.decide"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    decision: z.enum(["approve", "reject"]),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const approval = await db.highRiskApproval.findUnique({ where: { id: String(req.params.id) } });
  if (!approval) throw new NotFoundError("APPROVAL_NOT_FOUND", "Approval not found.");
  if (approval.status !== "pending") throw new ConflictError("APPROVAL_DECIDED", `Approval is already ${approval.status}.`);
  if (approval.expiresAt <= new Date()) {
    await db.highRiskApproval.update({ where: { id: approval.id }, data: { status: "expired" } });
    throw new ConflictError("APPROVAL_EXPIRED", "Approval expired; request again.");
  }
  if (approval.requestedById === actor.userId) {
    throw new ForbiddenError("DUAL_CONTROL", "The requester cannot approve their own high-risk action.");
  }
  const hash = paramsHash(approval.params);
  if (hash !== approval.paramsHash) {
    throw new ConflictError("PARAMS_CHANGED", "Approval parameters changed after request; refusing to execute.");
  }
  if (body.decision === "reject") {
    await db.$transaction(async (tx) => {
      await tx.highRiskApproval.update({
        where: { id: approval.id },
        data: { status: "rejected", approverId: actor.userId, decisionReason: body.reason, decidedAt: new Date() },
      });
      const params = approval.params as Record<string, unknown>;
      if (params.decisionId) {
        await tx.moderationDecision.update({
          where: { id: String(params.decisionId) }, data: { status: "rejected" },
        }).catch(() => {});
      }
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.approvals.rejected", targetType: "approval", targetId: approval.id,
        reason: body.reason, after: { kind: approval.kind },
        requestId: req.requestId, ip: req.ip,
      });
    });
    res.json({ item: { id: approval.id, status: "rejected" } });
    return;
  }
  // Approve + execute atomically-ish: mark approved, execute, mark executed.
  await db.highRiskApproval.update({
    where: { id: approval.id },
    data: { status: "approved", approverId: actor.userId, decisionReason: body.reason, decidedAt: new Date() },
  });
  try {
    const result = await executeApproval(approval, actor, req);
    await db.$transaction(async (tx) => {
      await tx.highRiskApproval.update({
        where: { id: approval.id },
        data: { status: "executed", executedAt: new Date(), executionResult: result as never },
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.approvals.executed", targetType: "approval", targetId: approval.id,
        reason: body.reason, after: { kind: approval.kind, result },
        requestId: req.requestId, ip: req.ip,
      });
    });
    res.json({ item: { id: approval.id, status: "executed", result } });
  } catch (err) {
    await db.highRiskApproval.update({
      where: { id: approval.id }, data: { status: "failed" },
    }).catch(() => {});
    throw err;
  }
}));

router.post(`${A}/approvals/:id/cancel`, ...guard("admin.approvals.request", "admin.approvals.decide"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const approval = await db.highRiskApproval.findUnique({ where: { id: String(req.params.id) } });
  if (!approval) throw new NotFoundError("APPROVAL_NOT_FOUND", "Approval not found.");
  if (approval.requestedById !== actor.userId && !hasPermission(actor, "admin.approvals.decide")) {
    throw new ForbiddenError("NOT_REQUESTER", "Only the requester or an approver can cancel.");
  }
  if (approval.status !== "pending") throw new ConflictError("APPROVAL_DECIDED", `Approval is already ${approval.status}.`);
  await db.highRiskApproval.update({ where: { id: approval.id }, data: { status: "cancelled" } });
  res.json({ item: { id: approval.id, status: "cancelled" } });
}));

// ---- Admin exports ----
router.post(`${A}/exports`, ...guard("admin.exports.request"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    kind: z.enum(EXPORT_KINDS),
    params: z.record(z.string(), z.unknown()).default({}),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const created = await db.$transaction(async (tx) => {
    const exp = await tx.adminExportRequest.create({
      data: { kind: body.kind, params: body.params as never, requestedById: actor.userId },
    });
    const params = { exportId: exp.id, kind: body.kind, reason: body.reason };
    const approval = await tx.highRiskApproval.create({
      data: {
        kind: "admin_export", params,
        paramsHash: paramsHash(params),
        requestedById: actor.userId,
        expiresAt: new Date(Date.now() + 7 * 86_400_000),
      },
    });
    await tx.adminExportRequest.update({ where: { id: exp.id }, data: { approvalId: approval.id } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.exports.requested", targetType: "admin_export", targetId: exp.id,
      reason: body.reason, after: { kind: body.kind, approvalId: approval.id },
      requestId: req.requestId, ip: req.ip,
    });
    return { exp, approval };
  });
  res.status(201).json({
    item: {
      id: created.exp.id, kind: created.exp.kind, status: created.exp.status,
      approvalId: created.approval.id,
      message: "Export requires dual approval before generation.",
    },
  });
}));

router.get(`${A}/exports`, ...guard("admin.exports.request", "admin.exports.download"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const rows = await db.adminExportRequest.findMany({
    where: hasPermission(actor, "admin.audit.read") ? {} : { requestedById: actor.userId },
    orderBy: { createdAt: "desc" }, take: 50,
  });
  res.json({
    items: rows.map((r) => ({
      id: r.id, kind: r.kind, status: r.status, rowCount: r.rowCount,
      sizeBytes: r.sizeBytes, expiresAt: iso(r.expiresAt), createdAt: iso(r.createdAt),
      approvalId: r.approvalId,
    })),
  });
}));

router.get(`${A}/exports/:id/download`, ...guard("admin.exports.download"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  await assertHighRisk(req, typeof req.query.currentPassword === "string" ? req.query.currentPassword : undefined);
  const row = await db.adminExportRequest.findUnique({ where: { id: String(req.params.id) } });
  if (!row) throw new NotFoundError("EXPORT_NOT_FOUND", "Export not found.");
  if (row.status !== "ready" || !row.storageKey) {
    throw new ConflictError("EXPORT_NOT_READY", `Export is ${row.status}.`);
  }
  if (row.expiresAt && row.expiresAt <= new Date()) {
    throw new ConflictError("EXPORT_EXPIRED", "Export expired; request a new one.");
  }
  const data = await readAdminExportFile(row.storageKey);
  await db.$transaction(async (tx) => {
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.exports.downloaded", targetType: "admin_export", targetId: row.id,
      after: { kind: row.kind, rowCount: row.rowCount },
      requestId: req.requestId, ip: req.ip,
    });
  });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="aptiverse-${row.kind}-export.csv"`);
  res.setHeader("Cache-Control", "no-store");
  res.send(data);
}));

// ---- Support (admin) ----
// B11: the agent workspace lives in modules/support/routes.ts. This DTO
// remains only for the P30 bootstrap aggregate (bounded, latest first).
export async function supportDtos(limit = 50) {
  const rows = await db.supportTicket.findMany({
    orderBy: [{ updatedAt: "desc" }], take: limit,
    include: {
      requester: { select: { name: true } },
      assignee: { select: { name: true } },
      messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true } } } },
    },
  });
  const label: Record<string, string> = {
    OPEN: "Open", ASSIGNED: "Assigned", IN_PROGRESS: "In Progress",
    WAITING_USER: "Waiting for User", WAITING_INTERNAL: "Waiting Internal",
    RESOLVED: "Resolved", CLOSED: "Closed",
  };
  return rows.map((t) => ({
    id: t.id, publicId: t.publicId, subject: t.subject, category: t.category,
    priority: t.priority === "critical" || t.priority === "high" ? "High" : t.priority === "low" ? "Low" : "Medium",
    priorityKey: t.priority,
    status: label[t.status] ?? t.status,
    statusKey: t.status,
    requester: t.requester?.name ?? t.guestName ?? "Guest",
    assignee: t.assignee?.name ?? "Unassigned",
    assigneeId: t.assigneeId, updated: fmtDate(t.updatedAt),
    messages: t.messages.map((m) => ({
      from: m.author?.name ?? (m.authorKind === "guest" ? "Guest" : "Support"),
      at: fmtDate(m.createdAt), body: m.body, internal: m.internal,
    })),
  }));
}

// ---- P30 bootstrap aggregate ----
router.get(`${A}/bootstrap`, ...guard("admin.dashboard.read"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const can = (...perms: Permission[]) => hasAnyPermission(actor, perms);
  const counts = await overviewCounts();
  const [users, organizations, content, engineering, hiring, cases, appeals, health, jobs, securityEvents, roles, assignments, auditRows, flags, flagHistory, settingsRows, announcements, tickets, approvals] =
    await Promise.all([
      can("admin.users.read", "admin.users.read_limited")
        ? db.user.findMany({
            where: { isAnonymous: false }, orderBy: { createdAt: "desc" }, take: 50,
            select: { id: true, name: true, email: true, role: true, banned: true, banExpires: true, emailVerified: true, twoFactorEnabled: true, isAnonymous: true, createdAt: true },
          }).then((rows) => userDtos(actor, rows))
        : Promise.resolve([]),
      can("admin.organizations.read", "admin.organizations.read_limited")
        ? organizationDtos(actor, 50) : Promise.resolve([]),
      can("admin.content.read") ? contentDtos(50) : Promise.resolve([]),
      can("admin.content.read") ? engineeringDtos() : Promise.resolve({ submissions: [], evidence: [], reviewers: [] }),
      can("admin.organizations.read", "admin.organizations.read_limited")
        ? hiringDtos() : Promise.resolve({ employers: [], listings: [] }),
      can("admin.reports.read", "admin.reports.read_limited", "admin.investigation.read")
        ? db.moderationCase.findMany({
            orderBy: { createdAt: "desc" }, take: 50,
            include: { assignee: { select: { name: true } }, _count: { select: { reports: true } } },
          }).then((rows) => rows.map(caseDto))
        : Promise.resolve([]),
      can("admin.appeals.read", "admin.appeals.decide", "admin.appeals.decide_assigned")
        ? db.moderationAppeal.findMany({
            orderBy: { createdAt: "desc" }, take: 50,
            include: { appellant: { select: { name: true } } },
          }).then((rows) => rows.map(appealDto))
        : Promise.resolve([]),
      can("admin.health.read") ? systemHealth() : Promise.resolve(null),
      can("admin.jobs.read") ? jobDtos() : Promise.resolve(null),
      can("admin.security_events.read") ? securityEventDtos(50) : Promise.resolve([]),
      can("admin.roles.read") ? roleDtos() : Promise.resolve([]),
      can("admin.roles.read") ? assignmentDtos(50) : Promise.resolve([]),
      can("admin.audit.read", "admin.audit.read_limited")
        ? db.adminAuditLog.findMany({
            where: hasPermission(actor, "admin.audit.read")
              ? {}
              : { actorId: actor.userId },
            orderBy: { createdAt: "desc" }, take: 50,
            include: { actor: { select: { name: true } } },
          }).then((rows) => rows.map((r) => ({
            id: r.id, at: fmtDate(r.createdAt),
            actor: r.actor?.name ?? "System", actorRole: r.actorRole ?? "—",
            action: r.action, target: `${r.targetType}:${r.targetId}`,
            detail: r.reason ?? "", ip: r.ipMasked ?? "—", outcome: r.outcome,
          })))
        : Promise.resolve([]),
      can("admin.flags.read")
        ? db.featureFlag.findMany({ orderBy: { key: "asc" } }).then((rows) => rows.map((f) => ({
            id: f.id, key: f.key, name: f.name, description: f.description,
            enabled: f.enabled, rollout: f.rolloutPercent,
            environment: f.environment === "staging" ? "Staging" : "Production",
            audience: f.audience, version: f.version,
            updatedBy: f.updatedById ?? "Seed", updatedAt: fmtDate(f.updatedAt),
          })))
        : Promise.resolve([]),
      can("admin.flags.read")
        ? db.featureFlagHistory.findMany({
            orderBy: { createdAt: "desc" }, take: 30,
            include: { flag: { select: { key: true } } },
          }).then((rows) => rows.map((h) => ({
            id: h.id, flagKey: h.flag.key, change: h.reason, by: h.actorId ?? "System", at: fmtDate(h.createdAt),
          })))
        : Promise.resolve([]),
      can("admin.config.read")
        ? db.platformSetting.findMany().then((rows) => Object.fromEntries(rows.map((r) => [r.key, r.value])))
        : Promise.resolve({}),
      can("admin.announcements.read")
        ? db.platformAnnouncement.findMany({ orderBy: { createdAt: "desc" }, take: 50 })
            .then((rows) => rows.map((a) => ({
              id: a.id, title: a.title, body: a.body, audience: a.audience,
              status: a.status === "published" ? "Published" : a.status === "scheduled" ? "Scheduled" : "Draft",
              statusKey: a.status,
              publishedAt: a.publishedAt ? fmtDate(a.publishedAt) : a.publishAt ? fmtDate(a.publishAt) : "—", version: a.version,
              author: a.authorId ?? "Platform",
            })))
        : Promise.resolve([]),
      can("admin.support.read") ? supportDtos(50) : Promise.resolve([]),
      can("admin.approvals.request", "admin.approvals.decide")
        ? db.highRiskApproval.findMany({
            where: { status: "pending" }, orderBy: { createdAt: "asc" }, take: 20,
            include: { requestedBy: { select: { name: true } } },
          }).then((rows) => rows.map((r) => ({
            id: r.id, kind: r.kind, status: r.status, params: r.params,
            requestedBy: r.requestedBy.name, requestedById: r.requestedById,
            expiresAt: iso(r.expiresAt),
          })))
        : Promise.resolve([]),
    ]);
  const incidents = can("admin.incidents.read")
    ? await db.securityIncident.findMany({
        orderBy: { createdAt: "desc" }, take: 30,
        include: { owner: { select: { name: true } }, updates: { orderBy: { createdAt: "asc" } } },
      }).then((rows) => rows.map((i) => ({
        id: i.id, publicId: i.publicId, title: i.title, severity: i.severity,
        status: i.status, service: i.category,
        startedAt: fmtDate(i.detectedAt), owner: i.owner?.name ?? "Unassigned",
        summary: i.summary, containment: i.containment, resolution: i.resolution,
        updates: i.updates.map((u) => ({ at: fmtDate(u.createdAt), author: u.authorId ?? "System", note: u.body })),
      })))
    : [];
  res.json({
    item: {
      actor: {
        userId: actor.userId, name: actor.name, email: actor.email,
        roles: actor.roles, permissions: actor.permissions,
        twoFactorEnabled: actor.twoFactorEnabled,
      },
      counts,
      metrics: [
        { id: "users", label: "Total Users", value: String(counts.totalUsers), sub: `+${counts.newUsers30d} in last 30 days`, tone: "success" },
        { id: "active", label: "Active Users", value: String(counts.activeUsers30d), sub: "Unique active users (30d)" },
        { id: "learners", label: "Learners", value: String(counts.learners), sub: "Enrolled in ≥1 path" },
        { id: "orgs", label: "Active Organizations", value: String(counts.activeOrganizations), sub: "Hiring organizations" },
        { id: "mod", label: "Open Moderation Cases", value: String(counts.openCases), sub: `${counts.openReports} open reports`, tone: counts.openCases ? "error" : "muted" },
        { id: "appeals", label: "Pending Appeals", value: String(counts.pendingAppeals), sub: "Awaiting independent review" },
      ],
      users, organizations, content,
      submissions: engineering.submissions, evidence: engineering.evidence,
      reviewers: engineering.reviewers,
      employers: hiring.employers, listings: hiring.listings,
      cases, appeals,
      services: health?.services ?? [], health,
      incidents,
      jobs: jobs?.runs ?? [], jobDefinitions: jobs?.definitions ?? [],
      worker: jobs?.worker ?? "unavailable — operator-processed",
      securityEvents, roles, assignments,
      matrix: MATRIX_ROWS.map((row) => ({ capability: row, levels: MATRIX[row] })),
      audit: auditRows, flags, flagHistory,
      settings: settingsRows, announcements, tickets, approvals,
      aiUsage: {
        available: false,
        note: "AI provider usage is unavailable until B17. Curriculum generation is a labelled template simulation (B09).",
      },
    },
  });
}));
