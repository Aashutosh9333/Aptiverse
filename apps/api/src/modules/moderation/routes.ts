// B10 moderation API (P30 queue + P31 case workspace). Findings, decision
// and execution are separate; permanent suspension only executes after
// dual approval. Reporter identity is redacted unless the actor holds
// full reports permission. No auto-enforcement from report volume, ever.
import { createHash } from "node:crypto";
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
  actorOf, assertHighRisk, assertRecentAuth, hasPermission,
  requirePermission, withAdminActor, type AdminActor, type Permission,
} from "../authorization/core.js";
import { audit, redact } from "../audit/core.js";
import { fmtDate, iso, notify, optionalPassword, paramsHash, parse, publicId, reasonField } from "../admin/shared.js";
import { applyEnforcement, reverseEnforcement } from "./enforcement.js";
import {
  canTransitionCase, CATEGORY_LABELS, DECISION_TYPES, isPolicyCode, POLICIES,
  policiesFor, REPORT_CATEGORIES,
} from "./taxonomy.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

const priorityLabel = (p: string) => p === "critical" || p === "high" ? "High" : p === "low" ? "Low" : "Medium";
const caseStatusLabel = (s: string) =>
  s === "OPEN" ? "Awaiting review" : s === "ASSIGNED" || s === "INVESTIGATING" || s === "ESCALATED" || s === "APPEALED"
    ? "In investigation" : s === "RESOLVED" ? "Action taken" : "Closed";

export function caseDto(c: {
  id: string; publicId: string; title: string; category: string; priority: string;
  status: string; createdAt: Date; assignee?: { name: string } | null;
  _count?: { reports: number };
}) {
  return {
    id: c.id, publicId: c.publicId, title: c.title,
    category: CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category,
    categoryKey: c.category,
    priority: priorityLabel(c.priority), priorityKey: c.priority,
    status: caseStatusLabel(c.status), statusKey: c.status,
    assignee: c.assignee?.name ?? "Unassigned",
    reportedAt: fmtDate(c.createdAt), createdAt: iso(c.createdAt),
    reports: c._count?.reports ?? 0,
  };
}

async function findCase(idOrPublic: string) {
  const kase = await db.moderationCase.findFirst({
    where: { OR: [{ id: idOrPublic }, { publicId: idOrPublic }] },
  });
  if (!kase) throw new NotFoundError("CASE_NOT_FOUND", "Moderation case not found.");
  return kase;
}

router.get(`${A}/moderation/policies`, ...guard("admin.investigation.read", "admin.investigation.read_limited", "admin.reports.read"), asyncHandler(async (_req, res) => {
  res.json({ items: POLICIES });
}));

// ---- Reports (admin) ----
router.get(`${A}/reports`, ...guard("admin.reports.read", "admin.reports.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const q = parse(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(25),
    cursor: z.string().max(128).optional(),
    status: z.string().max(40).optional(),
    category: z.string().max(40).optional(),
    q: z.string().max(200).optional(),
  }).passthrough(), req.query);
  const where: Record<string, unknown> = {};
  if (q.status) where.status = q.status;
  if (q.category) where.category = q.category;
  if (q.q) where.OR = [{ publicId: { contains: q.q, mode: "insensitive" } }, { details: { contains: q.q, mode: "insensitive" } }];
  const rows = await db.contentReport.findMany({
    where: where as never, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: q.limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
    include: { reporter: { select: { id: true, name: true } }, caseLinks: { select: { caseId: true } } },
  });
  const page = rows.slice(0, q.limit);
  const full = hasPermission(actor, "admin.reports.read");
  res.json({
    items: page.map((r) => ({
      id: r.id, publicId: r.publicId, targetType: r.targetType,
      targetId: r.targetUserId ?? r.targetOrganizationId ?? r.targetJobId ?? r.targetPortfolioId ??
        r.targetResourceId ?? r.targetProjectId ?? r.targetMessageId ?? r.targetTopicId ?? r.targetSubmissionId ?? r.targetThreadId ?? r.targetPostId,
      category: r.category, categoryLabel: CATEGORY_LABELS[r.category as keyof typeof CATEGORY_LABELS] ?? r.category,
      details: full ? r.details : "",
      status: r.status, priority: r.priority,
      reporter: full ? { id: r.reporter.id, name: r.reporter.name } : null,
      caseIds: r.caseLinks.map((l) => l.caseId),
      createdAt: iso(r.createdAt),
    })),
    nextCursor: rows.length > q.limit ? page[page.length - 1]?.id ?? null : null,
  });
}));

router.get(`${A}/reports/:id`, ...guard("admin.reports.read", "admin.reports.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const report = await db.contentReport.findFirst({
    where: { OR: [{ id: String(req.params.id) }, { publicId: String(req.params.id) }] },
    include: { reporter: { select: { id: true, name: true } }, caseLinks: { include: { case: { select: { id: true, publicId: true, status: true } } } } },
  });
  if (!report) throw new NotFoundError("REPORT_NOT_FOUND", "Report not found.");
  const full = hasPermission(actor, "admin.reports.read");
  res.json({
    item: {
      id: report.id, publicId: report.publicId, targetType: report.targetType,
      category: report.category, details: full ? report.details : "",
      status: report.status, priority: report.priority,
      reporter: full ? report.reporter : null,
      cases: report.caseLinks.map((l) => l.case),
      createdAt: iso(report.createdAt),
      policies: policiesFor(report.category),
    },
  });
}));

router.patch(`${A}/reports/:id`, ...guard("admin.reports.triage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    status: z.enum(["open", "triaged", "dismissed"]).optional(),
    priority: z.enum(["low", "normal", "high", "critical"]).optional(),
    reason: reasonField,
  }).strict(), req.body);
  const report = await db.contentReport.findUnique({ where: { id: String(req.params.id) } });
  if (!report) throw new NotFoundError("REPORT_NOT_FOUND", "Report not found.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.contentReport.update({
      where: { id: report.id },
      data: { ...(body.status ? { status: body.status } : {}), ...(body.priority ? { priority: body.priority } : {}) },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.reports.triaged", targetType: "report", targetId: report.id,
      reason: body.reason, before: { status: report.status, priority: report.priority },
      after: { status: row.status, priority: row.priority },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: { id: updated.id, status: updated.status, priority: updated.priority } });
}));

// ---- Queue + cases ----
router.get(`${A}/moderation/queue`, ...guard("admin.reports.read", "admin.reports.read_limited", "admin.investigation.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(25),
    cursor: z.string().max(128).optional(),
    status: z.string().max(40).optional(),
    priority: z.string().max(20).optional(),
    category: z.string().max(40).optional(),
    assignee: z.string().max(128).optional(),
    unassigned: z.enum(["true", "false"]).optional(),
    q: z.string().max(200).optional(),
  }).passthrough(), req.query);
  const where: Record<string, unknown> = {};
  if (q.status) where.status = q.status;
  if (q.priority) where.priority = q.priority;
  if (q.category) where.category = q.category;
  if (q.assignee) where.assigneeId = q.assignee;
  if (q.unassigned === "true") where.assigneeId = null;
  if (q.q) where.OR = [{ publicId: { contains: q.q, mode: "insensitive" } }, { title: { contains: q.q, mode: "insensitive" } }];
  const [rows, counts] = await Promise.all([
    db.moderationCase.findMany({
      where: where as never,
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      include: { assignee: { select: { name: true } }, _count: { select: { reports: true } } },
    }),
    db.moderationCase.groupBy({ by: ["status"], _count: true }),
  ]);
  const page = rows.slice(0, q.limit);
  res.json({
    items: page.map(caseDto),
    counts: Object.fromEntries(counts.map((c) => [c.status, c._count])),
    nextCursor: rows.length > q.limit ? page[page.length - 1]?.id ?? null : null,
  });
}));

const caseCreateBody = z.object({
  title: z.string().trim().min(3).max(300),
  category: z.enum(REPORT_CATEGORIES),
  priority: z.enum(["low", "normal", "high", "critical"]).default("normal"),
  summary: z.string().max(4000).default(""),
  subjectUserId: z.string().max(128).optional(),
  organizationId: z.string().max(128).optional(),
  reportIds: z.array(z.string().max(128)).max(50).default([]),
  reason: reasonField,
}).strict();

router.post(`${A}/moderation/cases`, ...guard("admin.reports.triage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(caseCreateBody, req.body);
  const created = await db.$transaction(async (tx) => {
    const kase = await tx.moderationCase.create({
      data: {
        publicId: publicId("MOD"), title: body.title, category: body.category,
        priority: body.priority, summary: body.summary,
        subjectUserId: body.subjectUserId ?? null,
        organizationId: body.organizationId ?? null,
        source: body.reportIds.length ? "report" : "manual",
        createdById: actor.userId,
      },
    });
    for (const reportId of body.reportIds) {
      await tx.moderationCaseReport.create({ data: { caseId: kase.id, reportId, linkedById: actor.userId } });
      await tx.contentReport.update({ where: { id: reportId }, data: { status: "linked" } });
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.moderation.case.created", targetType: "moderation_case", targetId: kase.id,
      reason: body.reason, after: { publicId: kase.publicId, category: body.category, reports: body.reportIds.length },
      requestId: req.requestId, ip: req.ip,
    });
    return kase;
  });
  res.status(201).json({ item: caseDto({ ...created, assignee: null, _count: { reports: body.reportIds.length } }) });
}));

router.post(`${A}/moderation/cases/from-report/:reportId`, ...guard("admin.reports.triage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const report = await db.contentReport.findUnique({ where: { id: String(req.params.reportId) } });
  if (!report) throw new NotFoundError("REPORT_NOT_FOUND", "Report not found.");
  const existing = await db.moderationCaseReport.findFirst({ where: { reportId: report.id }, include: { case: true } });
  if (existing) {
    res.json({ item: caseDto({ ...existing.case, assignee: null }), existing: true });
    return;
  }
  const created = await db.$transaction(async (tx) => {
    const kase = await tx.moderationCase.create({
      data: {
        publicId: publicId("MOD"),
        title: `Reported ${report.targetType.replace(/_/g, " ")} — ${CATEGORY_LABELS[report.category as keyof typeof CATEGORY_LABELS] ?? report.category}`,
        category: report.category, priority: report.priority,
        summary: "Opened from a user report. Allegations are not proof; investigate before deciding.",
        subjectUserId: report.targetUserId,
        organizationId: report.targetOrganizationId,
        source: "report", createdById: actor.userId,
        dedupeKey: `report:${report.id}`,
      },
    });
    await tx.moderationCaseReport.create({ data: { caseId: kase.id, reportId: report.id, linkedById: actor.userId } });
    await tx.contentReport.update({ where: { id: report.id }, data: { status: "linked" } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.moderation.case.created", targetType: "moderation_case", targetId: kase.id,
      after: { publicId: kase.publicId, reportId: report.id },
      requestId: req.requestId, ip: req.ip,
    });
    return kase;
  });
  res.status(201).json({ item: caseDto({ ...created, assignee: null, _count: { reports: 1 } }) });
}));

async function caseAggregate(actor: AdminActor, idOrPublic: string) {
  const kase = await findCase(idOrPublic);
  const limited = !hasPermission(actor, "admin.investigation.read");
  const fullReports = hasPermission(actor, "admin.reports.read");
  const [reports, evidence, notes, decisions, enforcement, appeals, assignments, subject, assignee, auditRows] =
    await Promise.all([
      db.moderationCaseReport.findMany({
        where: { caseId: kase.id },
        include: { report: { include: { reporter: { select: { id: true, name: true } } } } },
        orderBy: { createdAt: "asc" },
      }),
      db.moderationEvidence.findMany({ where: { caseId: kase.id }, orderBy: { createdAt: "asc" } }),
      limited ? Promise.resolve([]) : db.moderationNote.findMany({
        where: { caseId: kase.id }, orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true } } },
      }),
      db.moderationDecision.findMany({
        where: { caseId: kase.id }, orderBy: { createdAt: "asc" },
        include: { decidedBy: { select: { name: true } } },
      }),
      db.enforcementAction.findMany({ where: { caseId: kase.id }, orderBy: { createdAt: "asc" } }),
      db.moderationAppeal.findMany({
        where: { caseId: kase.id }, orderBy: { createdAt: "asc" },
        include: { appellant: { select: { name: true } } },
      }),
      db.moderationCaseAssignment.findMany({ where: { caseId: kase.id }, orderBy: { createdAt: "asc" } }),
      kase.subjectUserId
        ? db.user.findUnique({
            where: { id: kase.subjectUserId },
            select: { id: true, name: true, email: true, banned: true, banExpires: true, createdAt: true },
          })
        : Promise.resolve(null),
      kase.assigneeId
        ? db.user.findUnique({ where: { id: kase.assigneeId }, select: { id: true, name: true } })
        : Promise.resolve(null),
      db.adminAuditLog.findMany({
        where: { targetType: "moderation_case", targetId: kase.id },
        orderBy: { createdAt: "asc" }, take: 100,
        select: { id: true, action: true, actorId: true, reason: true, outcome: true, createdAt: true },
      }),
    ]);
  const priorCases = kase.subjectUserId
    ? await db.moderationCase.count({
        where: { subjectUserId: kase.subjectUserId, id: { not: kase.id } },
      })
    : 0;
  return {
    ...caseDto({ ...kase, assignee, _count: { reports: reports.length } }),
    summary: kase.summary,
    findings: limited ? null : kase.findings,
    resolution: kase.resolution,
    version: kase.version,
    subjectUserId: kase.subjectUserId,
    organizationId: kase.organizationId,
    assigneeId: kase.assigneeId,
    subject: subject
      ? { id: subject.id, name: subject.name, email: fullReports ? subject.email : null, banned: subject.banned, banExpires: iso(subject.banExpires), registered: fmtDate(subject.createdAt) }
      : null,
    priorCases,
    policies: policiesFor(kase.category),
    reports: reports.map(({ report: r }) => ({
      id: r.id, publicId: r.publicId, targetType: r.targetType,
      targetId: r.targetUserId ?? r.targetOrganizationId ?? r.targetJobId ?? r.targetPortfolioId ??
        r.targetResourceId ?? r.targetProjectId ?? r.targetMessageId ?? r.targetTopicId ?? r.targetSubmissionId ?? r.targetThreadId ?? r.targetPostId,
      category: r.category, details: fullReports && !limited ? r.details : "",
      status: r.status, priority: r.priority,
      reporter: fullReports && !limited ? r.reporter : null,
      createdAt: iso(r.createdAt),
    })),
    evidence: evidence.map((e) => ({
      id: e.id, kind: e.kind, title: e.title,
      summary: limited ? "" : e.summary,
      snapshot: limited ? null : e.snapshot,
      sourceType: e.sourceType, sourceId: e.sourceId,
      integrityHash: e.integrityHash, capturedAt: iso(e.capturedAt),
      visibility: e.visibility, redacted: e.redacted,
    })),
    notes: notes.map((n) => ({
      id: n.id, kind: n.kind, body: n.body, author: n.author.name,
      authorId: n.authorId, version: n.version,
      createdAt: iso(n.createdAt), editedAt: iso(n.editedAt),
    })),
    decisions: decisions.map((d) => ({
      id: d.id, type: d.type, status: d.status, rationale: limited ? "" : d.rationale,
      policyRefs: d.policyRefs, durationDays: d.durationDays,
      decidedBy: d.decidedBy.name, decidedById: d.decidedById,
      approvalId: d.approvalId, executedAt: iso(d.executedAt), createdAt: iso(d.createdAt),
    })),
    enforcement: enforcement.map((e) => ({
      id: e.id, kind: e.kind, status: e.status, reason: limited ? "" : e.reason,
      startsAt: iso(e.startsAt), expiresAt: iso(e.expiresAt),
      targetUserId: e.targetUserId, targetOrganizationId: e.targetOrganizationId,
      targetJobId: e.targetJobId,
    })),
    appeals: appeals.map((a) => ({
      id: a.id, publicId: a.publicId, status: a.status,
      appellant: a.appellant.name, appellantId: a.appellantId,
      explanation: limited ? "" : a.explanation,
      outcome: a.outcome, outcomeReason: a.outcomeReason,
      assigneeId: a.assigneeId, createdAt: iso(a.createdAt),
    })),
    assignments: assignments.map((a) => ({
      id: a.id, action: a.action, assigneeId: a.assigneeId,
      previousAssigneeId: a.previousAssigneeId, assignedById: a.assignedById,
      reason: a.reason, createdAt: iso(a.createdAt),
    })),
    timeline: [
      ...assignments.map((a) => ({ at: iso(a.createdAt), kind: "assignment", title: `Case ${a.action}`, detail: a.reason })),
      ...decisions.map((d) => ({ at: iso(d.createdAt), kind: "decision", title: `Decision ${d.type} (${d.status})`, detail: limited ? "" : d.rationale })),
      ...enforcement.map((e) => ({ at: iso(e.createdAt), kind: "enforcement", title: `${e.kind} ${e.status}`, detail: limited ? "" : e.reason })),
      ...appeals.map((a) => ({ at: iso(a.createdAt), kind: "appeal", title: `Appeal ${a.status}`, detail: "" })),
      ...auditRows.map((a) => ({ at: iso(a.createdAt), kind: "audit", title: a.action, detail: a.reason ?? "" })),
    ].sort((x, y) => String(x.at).localeCompare(String(y.at))),
    audit: auditRows.map((a) => ({ ...a, createdAt: iso(a.createdAt) })),
    limited,
  };
}

router.get(`${A}/moderation/cases/:id`, ...guard("admin.investigation.read", "admin.investigation.read_limited"), asyncHandler(async (req, res) => {
  res.json({ item: await caseAggregate(actorOf(req), String(req.params.id)) });
}));

// Assignment: claim / assign / reassign / release / escalate (atomic).
router.post(`${A}/moderation/cases/:id/assign`, ...guard("admin.investigation.read"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    action: z.enum(["claim", "assign", "reassign", "release", "escalate"]),
    assigneeId: z.string().max(128).optional(),
    reason: z.string().trim().max(2000).default(""),
    version: z.number().int().min(1).optional(),
  }).strict(), req.body);
  const kase = await findCase(String(req.params.id));
  if (body.version && body.version !== kase.version) {
    throw new ConflictError("VERSION_CONFLICT", "Case changed since you loaded it; reload and retry.");
  }
  let nextAssignee: string | null = kase.assigneeId;
  let nextStatus = kase.status;
  if (body.action === "claim") {
    if (kase.assigneeId && kase.assigneeId !== actor.userId) {
      throw new ConflictError("ALREADY_ASSIGNED", "Case is already assigned to another moderator.");
    }
    nextAssignee = actor.userId;
    if (nextStatus === "OPEN") nextStatus = "ASSIGNED";
  } else if (body.action === "assign" || body.action === "reassign") {
    if (!body.assigneeId) throw new ValidationError("ASSIGNEE_REQUIRED", "assigneeId is required.");
    const target = await db.platformRoleAssignment.findFirst({
      where: {
        userId: body.assigneeId, revokedAt: null,
        role: { key: { in: ["MODERATOR", "PLATFORM_ADMIN", "SUPER_ADMIN"] } },
      },
    });
    const legacy = await db.user.findUnique({ where: { id: body.assigneeId }, select: { role: true } });
    if (!target && legacy?.role !== "admin") {
      throw new ForbiddenError("ASSIGNEE_NOT_MODERATOR", "Assignee must hold a moderator or admin platform role.");
    }
    nextAssignee = body.assigneeId;
    if (nextStatus === "OPEN") nextStatus = "ASSIGNED";
  } else if (body.action === "release") {
    if (kase.assigneeId !== actor.userId && !hasPermission(actor, "admin.appeals.decide")) {
      throw new ForbiddenError("NOT_ASSIGNEE", "Only the assignee or an admin can release this case.");
    }
    nextAssignee = null;
    if (nextStatus === "ASSIGNED") nextStatus = "OPEN";
  } else if (body.action === "escalate") {
    if (!body.reason) throw new ValidationError("REASON_REQUIRED", "Escalation requires a reason.");
    nextStatus = "ESCALATED";
  }
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.moderationCase.updateMany({
      where: { id: kase.id, version: kase.version },
      data: {
        assigneeId: nextAssignee, status: nextStatus,
        ...(body.action === "escalate" ? { escalatedAt: new Date(), priority: "high" } : {}),
        version: { increment: 1 },
      },
    });
    if (row.count === 0) throw new ConflictError("VERSION_CONFLICT", "Case changed concurrently; reload and retry.");
    await tx.moderationCaseAssignment.create({
      data: {
        caseId: kase.id, assigneeId: nextAssignee,
        previousAssigneeId: kase.assigneeId, assignedById: actor.userId,
        action: body.action, reason: body.reason,
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: `admin.moderation.case.${body.action}`, targetType: "moderation_case", targetId: kase.id,
      reason: body.reason || null,
      before: { assigneeId: kase.assigneeId, status: kase.status },
      after: { assigneeId: nextAssignee, status: nextStatus },
      requestId: req.requestId, ip: req.ip,
    });
    return tx.moderationCase.findUniqueOrThrow({ where: { id: kase.id } });
  });
  res.json({ item: { id: updated.id, status: updated.status, assigneeId: updated.assigneeId, version: updated.version } });
}));

router.patch(`${A}/moderation/cases/:id`, ...guard("admin.investigation.read"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    status: z.enum(["OPEN", "ASSIGNED", "INVESTIGATING", "ESCALATED", "RESOLVED", "APPEALED", "CLOSED"]).optional(),
    priority: z.enum(["low", "normal", "high", "critical"]).optional(),
    findings: z.string().max(8000).optional(),
    resolution: z.string().max(4000).optional(),
    reason: reasonField,
    version: z.number().int().min(1),
  }).strict(), req.body);
  const kase = await findCase(String(req.params.id));
  if (body.version !== kase.version) throw new ConflictError("VERSION_CONFLICT", "Case changed since you loaded it; reload and retry.");
  if (body.status && body.status !== kase.status && !canTransitionCase(kase.status, body.status)) {
    throw new ConflictError("INVALID_TRANSITION", `Case cannot move ${kase.status} → ${body.status}.`);
  }
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.moderationCase.updateMany({
      where: { id: kase.id, version: kase.version },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.priority ? { priority: body.priority } : {}),
        ...(body.findings !== undefined ? { findings: body.findings } : {}),
        ...(body.resolution !== undefined ? { resolution: body.resolution } : {}),
        ...(body.status === "RESOLVED" ? { resolvedAt: new Date() } : {}),
        ...(body.status === "INVESTIGATING" && kase.status === "RESOLVED" ? { reopenedCount: { increment: 1 } } : {}),
        version: { increment: 1 },
      },
    });
    if (row.count === 0) throw new ConflictError("VERSION_CONFLICT", "Case changed concurrently; reload and retry.");
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.moderation.case.updated", targetType: "moderation_case", targetId: kase.id,
      reason: body.reason,
      before: { status: kase.status, priority: kase.priority },
      after: { status: body.status ?? kase.status, priority: body.priority ?? kase.priority },
      requestId: req.requestId, ip: req.ip,
    });
    return tx.moderationCase.findUniqueOrThrow({ where: { id: kase.id } });
  });
  res.json({ item: { id: updated.id, status: updated.status, version: updated.version } });
}));

router.post(`${A}/moderation/cases/:id/reports`, ...guard("admin.reports.triage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ reportId: z.string().max(128), reason: reasonField }).strict(), req.body);
  const kase = await findCase(String(req.params.id));
  await db.$transaction(async (tx) => {
    await tx.moderationCaseReport.upsert({
      where: { caseId_reportId: { caseId: kase.id, reportId: body.reportId } },
      update: {},
      create: { caseId: kase.id, reportId: body.reportId, linkedById: actor.userId },
    });
    await tx.contentReport.update({ where: { id: body.reportId }, data: { status: "linked" } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.moderation.case.report_linked", targetType: "moderation_case", targetId: kase.id,
      reason: body.reason, after: { reportId: body.reportId },
      requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ ok: true });
}));

// Notes (restricted; author-only edit with revision history)
router.post(`${A}/moderation/cases/:id/notes`, ...guard("admin.investigation.notes"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    kind: z.enum(["note", "finding", "escalation"]).default("note"),
    body: z.string().trim().min(1).max(8000),
  }).strict(), req.body);
  const kase = await findCase(String(req.params.id));
  const note = await db.$transaction(async (tx) => {
    const created = await tx.moderationNote.create({
      data: { caseId: kase.id, authorId: actor.userId, kind: body.kind, body: body.body },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.moderation.note.created", targetType: "moderation_case", targetId: kase.id,
      after: { noteId: created.id, kind: body.kind },
      requestId: req.requestId, ip: req.ip,
    });
    return created;
  });
  res.status(201).json({ item: { id: note.id, kind: note.kind, createdAt: iso(note.createdAt) } });
}));

router.patch(`${A}/moderation/notes/:id`, ...guard("admin.investigation.notes"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ body: z.string().trim().min(1).max(8000), version: z.number().int().min(1) }).strict(), req.body);
  const note = await db.moderationNote.findUnique({ where: { id: String(req.params.id) } });
  if (!note) throw new NotFoundError("NOTE_NOT_FOUND", "Note not found.");
  if (note.authorId !== actor.userId) throw new ForbiddenError("NOTE_AUTHOR_ONLY", "Only the note author can edit it.");
  if (note.version !== body.version) throw new ConflictError("VERSION_CONFLICT", "Note changed since you loaded it.");
  const updated = await db.$transaction(async (tx) => {
    await tx.moderationNoteRevision.create({
      data: { noteId: note.id, editorId: actor.userId, previousBody: note.body },
    });
    const row = await tx.moderationNote.update({
      where: { id: note.id },
      data: { body: body.body, version: { increment: 1 }, editedAt: new Date() },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.moderation.note.edited", targetType: "moderation_case", targetId: note.caseId,
      after: { noteId: note.id, version: row.version },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: { id: updated.id, version: updated.version } });
}));

// Evidence capture (server-side snapshot, redacted, integrity hash)
async function snapshotFor(sourceType: string, sourceId: string): Promise<Record<string, unknown>> {
  switch (sourceType) {
    case "user": {
      const u = await db.user.findUnique({
        where: { id: sourceId },
        select: { id: true, name: true, createdAt: true, banned: true, profile: { select: { handle: true, headline: true, visibility: true, restricted: true } } },
      });
      if (!u) throw new NotFoundError("SOURCE_NOT_FOUND", "Evidence source not found.");
      return { ...u, createdAt: iso(u.createdAt) };
    }
    case "job": {
      const j = await db.job.findUnique({
        where: { id: sourceId },
        select: { id: true, title: true, status: true, description: true, organization: { select: { name: true } }, createdAt: true },
      });
      if (!j) throw new NotFoundError("SOURCE_NOT_FOUND", "Evidence source not found.");
      return { ...j, description: j.description.slice(0, 2000), createdAt: iso(j.createdAt) };
    }
    case "organization": {
      const o = await db.organization.findUnique({
        where: { id: sourceId },
        select: { id: true, name: true, status: true, verificationStatus: true, description: true, createdAt: true },
      });
      if (!o) throw new NotFoundError("SOURCE_NOT_FOUND", "Evidence source not found.");
      return { ...o, description: o.description.slice(0, 2000), createdAt: iso(o.createdAt) };
    }
    case "resource": {
      const r = await db.resource.findUnique({
        where: { id: sourceId },
        select: { id: true, title: true, url: true, visibility: true, status: true },
      });
      if (!r) throw new NotFoundError("SOURCE_NOT_FOUND", "Evidence source not found.");
      return { ...r };
    }
    case "project": {
      const p = await db.project.findUnique({
        where: { id: sourceId },
        select: { id: true, title: true, summary: true, visibility: true, status: true },
      });
      if (!p) throw new NotFoundError("SOURCE_NOT_FOUND", "Evidence source not found.");
      return { ...p, summary: p.summary.slice(0, 2000) };
    }
    case "message": {
      // Minimum necessary: the single reported message, truncated. Never a
      // conversation dump.
      const m = await db.message.findUnique({
        where: { id: sourceId },
        select: { id: true, senderId: true, body: true, createdAt: true, conversationId: true },
      });
      if (!m) throw new NotFoundError("SOURCE_NOT_FOUND", "Evidence source not found.");
      return {
        id: m.id, senderId: m.senderId, conversationId: m.conversationId,
        excerpt: (m.body ?? "").slice(0, 1000), createdAt: iso(m.createdAt),
      };
    }
    case "portfolio": {
      const p = await db.portfolio.findUnique({
        where: { id: sourceId },
        select: { id: true, userId: true, status: true, visibility: true, publishedDisplayName: true, publishedHeadline: true },
      });
      if (!p) throw new NotFoundError("SOURCE_NOT_FOUND", "Evidence source not found.");
      return { ...p };
    }
    default:
      throw new ValidationError("INVALID_SOURCE", `Unsupported evidence source ${sourceType}.`);
  }
}

router.post(`${A}/moderation/cases/:id/evidence`, ...guard("admin.investigation.evidence.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    kind: z.enum(["snapshot", "metadata", "screenshot", "attachment", "message_excerpt", "audit_ref", "historical"]),
    title: z.string().trim().min(1).max(300),
    summary: z.string().max(4000).default(""),
    sourceType: z.string().max(40).optional(),
    sourceId: z.string().max(128).optional(),
    snapshot: z.record(z.string(), z.unknown()).optional(),
    retentionDays: z.number().int().min(30).max(3650).default(730),
  }).strict(), req.body);
  const kase = await findCase(String(req.params.id));
  let snapshot: unknown = body.snapshot ? redact(body.snapshot) : null;
  if (body.sourceType && body.sourceId) {
    snapshot = redact(await snapshotFor(body.sourceType, body.sourceId));
  }
  const serialized = JSON.stringify(snapshot ?? {});
  if (serialized.length > 50_000) throw new ValidationError("EVIDENCE_TOO_LARGE", "Evidence snapshot exceeds 50KB.");
  const integrityHash = createHash("sha256")
    .update(JSON.stringify({ caseId: kase.id, kind: body.kind, title: body.title, snapshot }))
    .digest("hex");
  const evidence = await db.$transaction(async (tx) => {
    const created = await tx.moderationEvidence.create({
      data: {
        caseId: kase.id, kind: body.kind, title: body.title, summary: body.summary,
        snapshot: (snapshot ?? undefined) as never,
        sourceType: body.sourceType ?? null, sourceId: body.sourceId ?? null,
        integrityHash, capturedById: actor.userId,
        retentionUntil: new Date(Date.now() + body.retentionDays * 86_400_000),
        redacted: true,
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.moderation.evidence.captured", targetType: "moderation_case", targetId: kase.id,
      after: { evidenceId: created.id, kind: body.kind, integrityHash },
      requestId: req.requestId, ip: req.ip,
    });
    return created;
  });
  res.status(201).json({ item: { id: evidence.id, integrityHash } });
}));

// ---- Decisions ----
const decisionBody = z.object({
  type: z.enum(DECISION_TYPES),
  rationale: reasonField,
  policyRefs: z.array(z.string().max(40)).max(10).default([]),
  durationDays: z.number().int().min(1).max(365).optional(),
  scope: z.object({
    kind: z.enum(["RESTRICT_MESSAGING", "RESTRICT_CONTENT", "RESTRICT_PROFILE", "RESTRICT_JOB_POSTING"]).optional(),
    targetUserId: z.string().max(128).optional(),
    targetOrganizationId: z.string().max(128).optional(),
    targetJobId: z.string().max(128).optional(),
    targetPortfolioId: z.string().max(128).optional(),
    targetResourceId: z.string().max(128).optional(),
    targetProjectId: z.string().max(128).optional(),
    targetTopicId: z.string().max(128).optional(),
    targetPathId: z.string().max(128).optional(),
  }).strict().optional(),
  idempotencyKey: z.string().min(8).max(200).optional(),
  currentPassword: optionalPassword,
}).strict();

router.post(`${A}/moderation/cases/:id/decisions`, ...guard("admin.investigation.read"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(decisionBody, req.body);
  for (const ref of body.policyRefs) {
    if (!isPolicyCode(ref)) throw new ValidationError("INVALID_POLICY", `Unknown policy reference ${ref}.`);
  }
  const kase = await findCase(String(req.params.id));
  if (kase.subjectUserId === actor.userId) {
    throw new ForbiddenError("SELF_CASE", "You cannot decide a case about your own account.");
  }
  const isModeratorOnly = !hasPermission(actor, "admin.appeals.decide");
  if (body.type === "PERMANENT_SUSPENSION") {
    if (!hasPermission(actor, "admin.users.suspend_permanent.request")) {
      throw new ForbiddenError("ADMIN_FORBIDDEN", "Permanent suspension requires admin approval authority.");
    }
    await assertHighRisk(req, body.currentPassword);
  }
  if (body.type === "REMOVAL") {
    if (!hasPermission(actor, "admin.content.remove")) {
      throw new ForbiddenError("ADMIN_FORBIDDEN", "Content removal permission required.");
    }
    await assertHighRisk(req, body.currentPassword);
  }
  if (body.type === "TEMP_SUSPENSION") {
    if (!hasPermission(actor, "admin.users.suspend_temp")) {
      throw new ForbiddenError("ADMIN_FORBIDDEN", "Temporary suspension permission required.");
    }
    if (isModeratorOnly && (body.durationDays ?? 0) > 30) {
      throw new ForbiddenError("DURATION_LIMIT", "Moderators may suspend temporarily for at most 30 days.");
    }
    await assertRecentAuth(req, body.currentPassword);
  }
  if (body.idempotencyKey) {
    const existing = await db.moderationDecision.findUnique({ where: { idempotencyKey: body.idempotencyKey } });
    if (existing) {
      res.json({ item: { id: existing.id, type: existing.type, status: existing.status }, idempotent: true });
      return;
    }
  }
  const subjectId = body.scope?.targetUserId ?? kase.subjectUserId ?? undefined;
  const result = await db.$transaction(async (tx) => {
    const decision = await tx.moderationDecision.create({
      data: {
        caseId: kase.id, type: body.type,
        status: body.type === "PERMANENT_SUSPENSION" ? "pending_approval" : "recorded",
        rationale: body.rationale, policyRefs: body.policyRefs,
        scope: (body.scope ?? undefined) as never,
        durationDays: body.durationDays ?? null,
        decidedById: actor.userId, idempotencyKey: body.idempotencyKey ?? null,
      },
    });
    let approvalId: string | null = null;
    if (body.type === "PERMANENT_SUSPENSION") {
      if (!subjectId) throw new ValidationError("TARGET_REQUIRED", "Permanent suspension needs a subject user.");
      const params = {
        caseId: kase.id, decisionId: decision.id, targetUserId: subjectId,
        reason: body.rationale, policyRefs: body.policyRefs,
      };
      const approval = await tx.highRiskApproval.create({
        data: {
          kind: "permanent_suspension", params,
          paramsHash: paramsHash(params),
          requestedById: actor.userId,
          expiresAt: new Date(Date.now() + 7 * 86_400_000),
        },
      });
      approvalId = approval.id;
      await tx.moderationDecision.update({ where: { id: decision.id }, data: { approvalId } });
    } else if (body.type === "ESCALATE") {
      await tx.moderationCase.update({
        where: { id: kase.id },
        data: { status: "ESCALATED", escalatedAt: new Date(), priority: "high", version: { increment: 1 } },
      });
      await tx.moderationDecision.update({
        where: { id: decision.id }, data: { status: "executed", executedAt: new Date() },
      });
    } else if (body.type === "NO_VIOLATION" || body.type === "INSUFFICIENT_EVIDENCE") {
      await tx.moderationDecision.update({
        where: { id: decision.id }, data: { status: "executed", executedAt: new Date() },
      });
    } else {
      const kind =
        body.type === "WARNING" ? "WARNING"
        : body.type === "RESTRICTION" || body.type === "FEATURE_RESTRICTION" ? (body.scope?.kind ?? "RESTRICT_CONTENT")
        : body.type === "REMOVAL" ? "CONTENT_REMOVAL"
        : "SUSPEND_TEMP";
      await applyEnforcement(tx, {
        kind: kind as never,
        target: {
          userId: subjectId,
          organizationId: body.scope?.targetOrganizationId ?? kase.organizationId ?? undefined,
          jobId: body.scope?.targetJobId,
          portfolioId: body.scope?.targetPortfolioId,
          resourceId: body.scope?.targetResourceId,
          projectId: body.scope?.targetProjectId,
          topicId: body.scope?.targetTopicId,
          pathId: body.scope?.targetPathId,
        },
        reason: body.rationale,
        policyRef: body.policyRefs[0],
        durationDays: body.durationDays,
        caseId: kase.id, decisionId: decision.id,
        appliedById: actor.userId, actorRole: actor.roles[0] ?? null,
        requestId: req.requestId, ip: req.ip,
      });
      await tx.moderationDecision.update({
        where: { id: decision.id }, data: { status: "executed", executedAt: new Date() },
      });
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: `admin.moderation.decision.${body.type.toLowerCase()}`,
      targetType: "moderation_case", targetId: kase.id,
      reason: body.rationale,
      after: { decisionId: decision.id, type: body.type, approvalId },
      requestId: req.requestId, ip: req.ip,
    });
    return { decision, approvalId };
  });
  const fresh = await db.moderationDecision.findUniqueOrThrow({ where: { id: result.decision.id } });
  res.status(201).json({
    item: { id: fresh.id, type: fresh.type, status: fresh.status, approvalId: result.approvalId },
  });
}));

// Legacy P31 decision path (report id → case decision)
router.post(`${A}/reports/:id/decision`, ...guard("admin.investigation.read"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const link = await db.moderationCaseReport.findFirst({
    where: { reportId: String(req.params.id) },
    select: { caseId: true },
  });
  if (!link) throw new NotFoundError("CASE_NOT_FOUND", "Report is not linked to a case yet. Open a case first.");
  res.status(409).json({
    success: false, error: "USE_CASE_DECISION",
    message: `Record the decision on case ${link.caseId} via POST /api/v1/admin/moderation/cases/${link.caseId}/decisions.`,
    caseId: link.caseId,
  });
}));

// ---- Appeals (admin) ----
export function appealDto(a: {
  id: string; publicId: string; status: string; explanation: string;
  createdAt: Date; caseId: string | null; enforcementId: string | null;
  appellant?: { name: string }; assigneeId: string | null; outcome: string | null;
}) {
  return {
    id: a.id, publicId: a.publicId, caseId: a.caseId ?? "—",
    enforcementId: a.enforcementId,
    appellant: a.appellant?.name ?? "—",
    reason: a.explanation,
    status: a.status === "submitted" || a.status === "assigned" || a.status === "investigating"
      ? "Pending" : a.status === "reversed" || a.status === "modified" ? "Overturned" : "Upheld",
    statusKey: a.status, assigneeId: a.assigneeId, outcome: a.outcome,
    submitted: fmtDate(a.createdAt), createdAt: iso(a.createdAt),
  };
}

router.get(`${A}/appeals`, ...guard("admin.appeals.read", "admin.appeals.decide", "admin.appeals.decide_assigned"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const q = parse(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(25),
    status: z.string().max(40).optional(),
  }).passthrough(), req.query);
  const moderatorOnly = !hasPermission(actor, "admin.appeals.decide") &&
    hasPermission(actor, "admin.appeals.decide_assigned");
  const rows = await db.moderationAppeal.findMany({
    where: {
      ...(q.status ? { status: q.status } : {}),
      ...(moderatorOnly ? { OR: [{ assigneeId: actor.userId }, { assigneeId: null }] } : {}),
    },
    orderBy: { createdAt: "asc" }, take: q.limit,
    include: { appellant: { select: { name: true } } },
  });
  res.json({ items: rows.map(appealDto) });
}));

router.post(`${A}/appeals/:id/assign`, ...guard("admin.appeals.decide", "admin.appeals.decide_assigned"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    assigneeId: z.string().max(128).optional(),
    reason: z.string().trim().max(2000).default(""),
  }).strict(), req.body);
  const appeal = await db.moderationAppeal.findUnique({ where: { id: String(req.params.id) } });
  if (!appeal) throw new NotFoundError("APPEAL_NOT_FOUND", "Appeal not found.");
  const assigneeId = body.assigneeId ?? actor.userId;
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.moderationAppeal.update({
      where: { id: appeal.id },
      data: { assigneeId, status: appeal.status === "submitted" ? "assigned" : appeal.status },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.appeals.assigned", targetType: "appeal", targetId: appeal.id,
      reason: body.reason || null, after: { assigneeId },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: { id: updated.id, status: updated.status, assigneeId: updated.assigneeId } });
}));

router.post(`${A}/appeals/:id/decide`, ...guard("admin.appeals.decide", "admin.appeals.decide_assigned"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    outcome: z.enum(["upheld", "modified", "reversed"]),
    reason: reasonField,
    replacement: z.object({
      kind: z.enum(["WARNING", "RESTRICT_MESSAGING", "RESTRICT_CONTENT", "RESTRICT_PROFILE", "RESTRICT_JOB_POSTING", "SUSPEND_TEMP"]),
      durationDays: z.number().int().min(1).max(365).optional(),
    }).strict().optional(),
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertRecentAuth(req, body.currentPassword);
  const appeal = await db.moderationAppeal.findUnique({
    where: { id: String(req.params.id) },
    include: { enforcement: true, decision: true },
  });
  if (!appeal) throw new NotFoundError("APPEAL_NOT_FOUND", "Appeal not found.");
  if (!["submitted", "assigned", "investigating"].includes(appeal.status)) {
    throw new ConflictError("APPEAL_DECIDED", "Appeal already decided.");
  }
  const moderatorOnly = !hasPermission(actor, "admin.appeals.decide");
  if (moderatorOnly && appeal.assigneeId !== actor.userId) {
    throw new ForbiddenError("APPEAL_NOT_ASSIGNED", "Moderators may only decide appeals assigned to them (claim it first).");
  }
  // Independence: never decide an appeal of your own decision/enforcement.
  if (appeal.decision?.decidedById === actor.userId || appeal.enforcement?.appliedById === actor.userId) {
    throw new ForbiddenError("APPEAL_INDEPENDENCE", "You cannot decide an appeal of your own decision. Another authorized reviewer must decide.");
  }
  if (appeal.appellantId === actor.userId) {
    throw new ForbiddenError("SELF_APPEAL", "You cannot decide your own appeal.");
  }
  const updated = await db.$transaction(async (tx) => {
    if ((body.outcome === "reversed" || body.outcome === "modified") && appeal.enforcementId) {
      const enf = await tx.enforcementAction.findUnique({ where: { id: appeal.enforcementId } });
      if (enf && enf.status === "active") {
        await reverseEnforcement(tx, enf.id, {
          reversedById: actor.userId, actorRole: actor.roles[0] ?? null,
          reason: `Appeal ${body.outcome}: ${body.reason}`,
          requestId: req.requestId, ip: req.ip, status: "reversed",
        });
      }
    }
    if (body.outcome === "modified" && body.replacement) {
      await applyEnforcement(tx, {
        kind: body.replacement.kind,
        target: { userId: appeal.appellantId },
        reason: `Appeal modification: ${body.reason}`,
        durationDays: body.replacement.durationDays,
        caseId: appeal.caseId ?? undefined,
        appliedById: actor.userId, actorRole: actor.roles[0] ?? null,
        requestId: req.requestId, ip: req.ip,
      });
    }
    const row = await tx.moderationAppeal.update({
      where: { id: appeal.id },
      data: {
        status: body.outcome, outcome: body.outcome, outcomeReason: body.reason,
        decidedById: actor.userId, decidedAt: new Date(),
      },
    });
    if (appeal.caseId) {
      await tx.moderationCase.update({
        where: { id: appeal.caseId },
        data: { status: body.outcome === "upheld" ? "RESOLVED" : "INVESTIGATING", version: { increment: 1 } },
      }).catch(() => {});
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: `admin.appeals.${body.outcome}`, targetType: "appeal", targetId: appeal.id,
      reason: body.reason, after: { outcome: body.outcome },
      requestId: req.requestId, ip: req.ip,
    });
    await notify(
      tx, appeal.appellantId, "security.appeal_decided",
      `Your appeal was ${body.outcome}. ${body.reason.slice(0, 300)}`,
      "/settings", `appeal-decided:${appeal.id}`,
    ).catch(() => {});
    return row;
  });
  res.json({ item: { id: updated.id, status: updated.status } });
}));

export { caseAggregate };
