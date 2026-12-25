// B10 user-facing reporting + appeals. Support tickets moved to the B11 support module. Targets must exist and
// be visible/authorized for the reporter; reporter identity is never
// shown to the reported party. Report volume raises priority only —
// it never auto-enforces. Suspended users may reach appeal endpoints
// (middleware/auth.ts exception) and nothing else.
import { createHash } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import { iso, parse, publicId } from "../admin/shared.js";
import { CATEGORY_PRIORITY, REPORT_CATEGORIES, TARGET_TYPES } from "../moderation/taxonomy.js";
import { configValue } from "../platform-config/core.js";

export const router = Router();
const reportRateLimit = createRateLimiter({ name: "reports", windowMs: 15 * 60_000, max: 20 });

const reportBody = z.object({
  targetType: z.enum(TARGET_TYPES),
  targetId: z.string().min(1).max(128),
  category: z.enum(REPORT_CATEGORIES),
  details: z.string().trim().max(4000).default(""),
}).strict();

async function resolveTarget(
  reporterId: string,
  targetType: string,
  targetId: string,
): Promise<{ fields: Record<string, string>; subjectUserId?: string; organizationId?: string }> {
  switch (targetType) {
    case "user": {
      const u = await db.user.findUnique({ where: { id: targetId }, select: { id: true, isAnonymous: true } });
      if (!u || u.isAnonymous) throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      if (u.id === reporterId) throw new ValidationError("SELF_REPORT", "You cannot report yourself.");
      return { fields: { targetUserId: u.id }, subjectUserId: u.id };
    }
    case "organization": {
      const o = await db.organization.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!o) throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      return { fields: { targetOrganizationId: o.id }, organizationId: o.id };
    }
    case "job": {
      const j = await db.job.findUnique({ where: { id: targetId }, select: { id: true, status: true, organizationId: true } });
      if (!j || j.status === "DRAFT") throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      return { fields: { targetJobId: j.id }, organizationId: j.organizationId };
    }
    case "portfolio": {
      const p = await db.portfolio.findUnique({ where: { id: targetId }, select: { id: true, userId: true, visibility: true, status: true } });
      if (!p || p.visibility !== "public" || p.status !== "published") {
        throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      }
      return { fields: { targetPortfolioId: p.id }, subjectUserId: p.userId };
    }
    case "resource": {
      const r = await db.resource.findUnique({ where: { id: targetId }, select: { id: true, visibility: true } });
      if (!r || r.visibility !== "public") throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      return { fields: { targetResourceId: r.id } };
    }
    case "project": {
      const p = await db.project.findUnique({ where: { id: targetId }, select: { id: true, visibility: true, ownerId: true } });
      if (!p || p.visibility !== "public") throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      return { fields: { targetProjectId: p.id }, subjectUserId: p.ownerId ?? undefined };
    }
    case "message": {
      const m = await db.message.findUnique({
        where: { id: targetId },
        select: { id: true, senderId: true, conversationId: true },
      });
      if (!m) throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      const participant = await db.conversationParticipant.findFirst({
        where: { conversationId: m.conversationId, userId: reporterId },
        select: { id: true },
      }).catch(() => null);
      if (!participant) throw new ForbiddenError("NOT_PARTICIPANT", "You can only report messages in your conversations.");
      if (m.senderId === reporterId) throw new ValidationError("SELF_REPORT", "You cannot report your own message.");
      return { fields: { targetMessageId: m.id }, subjectUserId: m.senderId ?? undefined };
    }
    case "learning_topic": {
      const t = await db.topic.findUnique({ where: { id: targetId }, select: { id: true, editorialStatus: true } });
      if (!t || t.editorialStatus !== "PUBLISHED") throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      return { fields: { targetTopicId: t.id } };
    }
    case "submission": {
      const s = await db.submission.findUnique({ where: { id: targetId }, select: { id: true, contributorId: true } });
      if (!s) throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      return { fields: { targetSubmissionId: s.id }, subjectUserId: s.contributorId };
    }
    case "discussion_thread": {
      const t = await db.discussionThread.findUnique({
        where: { id: targetId }, select: { id: true, authorId: true, status: true, restricted: true },
      });
      if (!t || !["published", "archived"].includes(t.status) || t.restricted)
        throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      if (t.authorId === reporterId)
        throw new ValidationError("SELF_REPORT", "You cannot report your own discussion.");
      return { fields: { targetThreadId: t.id }, subjectUserId: t.authorId };
    }
    case "discussion_post": {
      const post = await db.discussionPost.findUnique({
        where: { id: targetId }, select: { id: true, authorId: true, status: true },
      });
      if (!post || post.status !== "published")
        throw new NotFoundError("TARGET_NOT_FOUND", "Report target not found.");
      if (post.authorId === reporterId)
        throw new ValidationError("SELF_REPORT", "You cannot report your own post.");
      return { fields: { targetPostId: post.id }, subjectUserId: post.authorId };
    }
    default:
      throw new ValidationError("INVALID_TARGET", "Unsupported report target.");
  }
}

router.post("/api/v1/reports", requireAuth, reportRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reportBody, req.body);
  const reporterId = req.user!.id;
  const target = await resolveTarget(reporterId, body.targetType, body.targetId);
  // Dedupe: same reporter+target+category within a UTC day is one report.
  const day = new Date().toISOString().slice(0, 10);
  const dedupeKey = createHash("sha256")
    .update(`${reporterId}:${body.targetType}:${body.targetId}:${body.category}:${day}`)
    .digest("hex");
  try {
    const report = await db.$transaction(async (tx) => {
      const created = await tx.contentReport.create({
        data: {
          publicId: publicId("RPT"),
          reporterId,
          targetType: body.targetType,
          ...target.fields,
          category: body.category,
          details: body.details,
          priority: CATEGORY_PRIORITY[body.category],
          dedupeKey,
        },
      });
      // Threshold raises priority of an existing open case only.
      const threshold = await configValue<number>("moderation.reportEscalationThreshold").catch(() => 5);
      const sameTarget = await tx.contentReport.count({
        where: { targetType: body.targetType, ...target.fields, status: { in: ["open", "triaged", "linked"] } },
      });
      if (sameTarget >= threshold) {
        await tx.moderationCase.updateMany({
          where: {
            status: { in: ["OPEN", "ASSIGNED", "INVESTIGATING"] },
            ...(target.subjectUserId ? { subjectUserId: target.subjectUserId } : {}),
            ...(target.organizationId ? { organizationId: target.organizationId } : {}),
          },
          data: { priority: "high" },
        });
      }
      return created;
    });
    res.status(201).json({
      item: { id: report.id, publicId: report.publicId, status: report.status },
      message: "Report received. A human reviewer will assess it; reports alone never trigger automatic action.",
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      const existing = await db.contentReport.findUnique({ where: { dedupeKey } });
      res.json({
        item: { id: existing?.id, publicId: existing?.publicId, status: existing?.status },
        duplicate: true,
        message: "You already reported this today; your existing report stands.",
      });
      return;
    }
    throw err;
  }
}));

router.get("/api/v1/reports/mine", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.contentReport.findMany({
    where: { reporterId: req.user!.id },
    orderBy: { createdAt: "desc" }, take: 50,
    select: { id: true, publicId: true, targetType: true, category: true, status: true, createdAt: true },
  });
  res.json({ items: rows.map((r) => ({ ...r, createdAt: iso(r.createdAt) })) });
}));

// ---- Appeals (appellant-facing; suspended users allowed here only) ----
router.get("/api/v1/moderation-appeals/eligible", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.enforcementAction.findMany({
    where: {
      targetUserId: req.user!.id, status: "active",
      kind: { in: ["WARNING", "RESTRICT_MESSAGING", "RESTRICT_CONTENT", "RESTRICT_PROFILE", "RESTRICT_JOB_POSTING", "SUSPEND_TEMP", "SUSPEND_PERMANENT", "CONTENT_REMOVAL"] },
    },
    orderBy: { createdAt: "desc" }, take: 20,
    select: { id: true, kind: true, reason: true, startsAt: true, expiresAt: true, caseId: true },
  });
  res.json({
    items: rows.map((r) => ({ ...r, startsAt: iso(r.startsAt), expiresAt: iso(r.expiresAt) })),
  });
}));

router.post("/api/v1/moderation-appeals", requireAuth, reportRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    enforcementId: z.string().max(128),
    explanation: z.string().trim().min(10).max(4000),
  }).strict(), req.body);
  const enforcement = await db.enforcementAction.findUnique({ where: { id: body.enforcementId } });
  if (!enforcement) throw new NotFoundError("ENFORCEMENT_NOT_FOUND", "Enforcement action not found.");
  const isSubject = enforcement.targetUserId === req.user!.id;
  let orgMember = false;
  if (!isSubject && enforcement.targetOrganizationId) {
    const member = await db.organizationMember.findFirst({
      where: {
        organizationId: enforcement.targetOrganizationId, userId: req.user!.id,
        status: "active", role: { in: ["owner", "admin"] },
      },
      select: { id: true },
    });
    orgMember = Boolean(member);
  }
  if (!isSubject && !orgMember) {
    throw new ForbiddenError("NOT_APPELLANT", "Only the affected user or an organization owner/admin may appeal this action.");
  }
  if (enforcement.status !== "active") {
    throw new ConflictError("NOT_ACTIVE", "This action is no longer active; no appeal is needed.");
  }
  try {
    const appeal = await db.$transaction(async (tx) => {
      const created = await tx.moderationAppeal.create({
        data: {
          publicId: publicId("APL"),
          enforcementId: enforcement.id,
          decisionId: enforcement.decisionId,
          caseId: enforcement.caseId,
          appellantId: req.user!.id,
          organizationId: enforcement.targetOrganizationId,
          explanation: body.explanation,
        },
      });
      if (enforcement.caseId) {
        await tx.moderationCase.update({
          where: { id: enforcement.caseId },
          data: { status: "APPEALED", version: { increment: 1 } },
        }).catch(() => {});
      }
      return created;
    });
    res.status(201).json({ item: { id: appeal.id, publicId: appeal.publicId, status: appeal.status } });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError("APPEAL_EXISTS", "An active appeal already exists for this action.");
    }
    throw err;
  }
}));

router.get("/api/v1/moderation-appeals/mine", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.moderationAppeal.findMany({
    where: { appellantId: req.user!.id },
    orderBy: { createdAt: "desc" }, take: 50,
    select: {
      id: true, publicId: true, status: true, outcome: true, outcomeReason: true,
      explanation: true, createdAt: true, decidedAt: true,
    },
  });
  res.json({
    items: rows.map((r) => ({ ...r, createdAt: iso(r.createdAt), decidedAt: iso(r.decidedAt) })),
  });
}));
