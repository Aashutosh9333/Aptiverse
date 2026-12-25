import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import {
  cleanText, jobInclude, jobPublicDto, notifyTx, pageMeta, pagination,
} from "../jobs/core.js";
import {
  DEFAULT_STAGES, REJECTION_REASONS, assertJobRelatedText, audit, auditTx,
  candidateSummaryDto, canViewApplicationDocuments, ensurePipeline,
  moveApplicationStage, notifyTeamTx, requireApplicationAccess,
  requireJobScope, requireOrgContext, requireOrgWritable,
  requirePermission, stageDef, visibleJobIds, type OrgContext,
} from "./core.js";

// B06 recruitment: dashboard, pipeline, candidates, bulk, notes/tags,
// evaluations, hiring team, decisions, analytics, activity/audit.
// Authorization is centralized in ./core.ts (permission matrix + scope).

export const router = Router();

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success)
    throw new ValidationError("VALIDATION_ERROR", "Validation failed.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  return r.data;
}
const rangeSchema = z.enum(["7d", "30d", "90d", "all"]).optional().default("30d");
function rangeStart(range: string): Date | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  return new Date(Date.now() - days * 86_400_000);
}
async function scopedJobWhere(ctx: OrgContext, jobId?: string) {
  const ids = await visibleJobIds(ctx);
  if (jobId) {
    await requireJobScope(ctx, jobId, "analytics.view");
    return { organizationId: ctx.organizationId, id: jobId };
  }
  return {
    organizationId: ctx.organizationId,
    ...(ids ? { id: { in: ids } } : {}),
  };
}
function ratio(numerator: number, denominator: number) {
  return {
    numerator, denominator,
    percent: denominator > 0 ? Math.round((numerator / denominator) * 100) : null,
  };
}

// ---------- Dashboard + analytics (actual rows only) ----------
async function recruitmentMetrics(ctx: OrgContext, range: string, jobId?: string) {
  requirePermission(ctx, "analytics.view");
  const jobWhere = await scopedJobWhere(ctx, jobId);
  const jobs = await db.job.findMany({ where: jobWhere, select: { id: true, status: true } });
  const jobIds = jobs.map((j) => j.id);
  const since = rangeStart(range);
  const appWhere = {
    jobId: { in: jobIds }, status: { not: "DRAFT" },
    ...(since ? { submittedAt: { gte: since } } : {}),
  };
  const [byStatus, stageRows, upcomingInterviews, activeOffers, evaluations, feedback] =
    await Promise.all([
      db.jobApplication.groupBy({ by: ["status"], where: appWhere, _count: { _all: true } }),
      db.jobApplication.groupBy({
        by: ["currentStageId"],
        where: { jobId: { in: jobIds }, status: { not: "DRAFT" } },
        _count: { _all: true },
      }),
      db.applicationInterview.count({
        where: {
          organizationId: ctx.organizationId, jobId: { in: jobIds },
          status: { in: ["scheduled", "reschedule_requested"] },
          scheduledAt: { gte: new Date() },
        },
      }),
      db.jobOffer.count({
        where: {
          organizationId: ctx.organizationId, jobId: { in: jobIds },
          status: { in: ["draft", "pending_approval", "approved", "sent"] },
        },
      }),
      db.candidateEvaluation.groupBy({
        by: ["status"],
        where: { organizationId: ctx.organizationId, jobId: { in: jobIds } },
        _count: { _all: true },
      }),
      db.interviewFeedback.groupBy({
        by: ["status"], where: { organizationId: ctx.organizationId },
        _count: { _all: true },
      }),
    ]);
  const statusCount = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const totalApplications = byStatus.reduce((a, r) => a + r._count._all, 0);
  const stageIds = stageRows.map((r) => r.currentStageId).filter(Boolean) as string[];
  const stages = stageIds.length
    ? await db.pipelineStage.findMany({ where: { id: { in: stageIds } }, select: { id: true, key: true, label: true } })
    : [];
  const stageCounts = DEFAULT_STAGES.map((def) => {
    const idsForKey = stages.filter((s) => s.key === def.key).map((s) => s.id);
    return {
      stageKey: def.key, label: def.label,
      count: stageRows
        .filter((r) => r.currentStageId && idsForKey.includes(r.currentStageId))
        .reduce((a, r) => a + r._count._all, 0),
    };
  });
  // Weekly submitted volume (12 weeks, actual submittedAt buckets).
  const weekSince = new Date(Date.now() - 84 * 86_400_000);
  const submittedRows = await db.jobApplication.findMany({
    where: { jobId: { in: jobIds }, submittedAt: { gte: weekSince } },
    select: { submittedAt: true }, take: 5000,
  });
  const weekly = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(weekSince.getTime() + i * 7 * 86_400_000);
    const end = new Date(start.getTime() + 7 * 86_400_000);
    return {
      weekStart: start.toISOString().slice(0, 10),
      submitted: submittedRows.filter((r) => r.submittedAt && r.submittedAt >= start && r.submittedAt < end).length,
    };
  });
  // Stage reach + conversion from append-only stage history (distinct apps).
  const reachRows = jobIds.length
    ? await db.$queryRaw<{ toStageKey: string; apps: bigint }[]>`
        SELECT h."toStageKey" AS "toStageKey", COUNT(DISTINCT h."applicationId") AS apps
        FROM "ApplicationStageHistory" h
        JOIN "JobApplication" a ON a."id" = h."applicationId"
        WHERE h."organizationId" = ${ctx.organizationId} AND a."jobId" = ANY(${jobIds})
        GROUP BY h."toStageKey"`
    : [];
  const reach = new Map(reachRows.map((r) => [r.toStageKey, Number(r.apps)]));
  // Applications submitted in scope count as reaching "applied" even before
  // any stage-history row exists.
  const appliedReach = Math.max(reach.get("applied") ?? 0, totalApplications);
  const conversions = DEFAULT_STAGES.filter((s) => s.kind === "active").map((def, i, arr) => {
    const reached = def.key === "applied" ? appliedReach : reach.get(def.key) ?? 0;
    const prev = i === 0 ? null : arr[i - 1].key === "applied" ? appliedReach : reach.get(arr[i - 1].key) ?? 0;
    return {
      stageKey: def.key, label: def.label, reached,
      fromPrevious: prev === null ? null : ratio(reached, prev),
    };
  });
  const offers = await db.jobOffer.groupBy({
    by: ["status"],
    where: { organizationId: ctx.organizationId, jobId: { in: jobIds } },
    _count: { _all: true },
  });
  const offerCount = (s: string) => offers.find((r) => r.status === s)?._count._all ?? 0;
  const sentOffers = offerCount("sent") + offerCount("accepted") + offerCount("declined") + offerCount("expired");
  // Median time-to-hire from submittedAt to HIRED status-history row.
  const hiredHistory = jobIds.length
    ? await db.applicationStatusHistory.findMany({
        where: { toStatus: "HIRED", application: { jobId: { in: jobIds } } },
        select: { createdAt: true, application: { select: { submittedAt: true } } },
        take: 1000,
      })
    : [];
  const hireDays = hiredHistory
    .filter((h) => h.application.submittedAt)
    .map((h) => (h.createdAt.getTime() - h.application.submittedAt!.getTime()) / 86_400_000)
    .sort((a, b) => a - b);
  const medianTimeToHireDays = hireDays.length
    ? Math.round(hireDays[Math.floor(hireDays.length / 2)] * 10) / 10
    : null;
  return {
    range, jobId: jobId ?? null,
    definitions: {
      totalApplications: "Submitted (non-draft) applications in range for jobs in your scope.",
      awaitingReview: "Current applications in SUBMITTED or UNDER_REVIEW (not range-limited).",
      conversion: "Distinct applications ever reaching a stage / distinct applications reaching the previous active stage, from stage history.",
      offerAcceptance: "Accepted offers / offers ever sent (sent+accepted+declined+expired).",
      medianTimeToHireDays: "Median days from submittedAt to the HIRED history row; null when nobody was hired.",
    },
    activeJobs: jobs.filter((j) => j.status === "PUBLISHED").length,
    draftJobs: jobs.filter((j) => j.status === "DRAFT").length,
    totalJobs: jobs.length,
    totalApplications,
    awaitingReview: statusCount("SUBMITTED") + statusCount("UNDER_REVIEW"),
    shortlisted: statusCount("SHORTLISTED"),
    interviewsScheduled: upcomingInterviews,
    activeOffers,
    hired: statusCount("HIRED"),
    rejected: statusCount("REJECTED"),
    withdrawn: statusCount("WITHDRAWN"),
    rejectionRate: ratio(statusCount("REJECTED"), totalApplications),
    offerAcceptance: ratio(offerCount("accepted"), sentOffers),
    medianTimeToHireDays,
    stageCounts, conversions, weekly,
    evaluations: {
      draft: evaluations.find((r) => r.status === "draft")?._count._all ?? 0,
      submitted: evaluations.find((r) => r.status === "submitted")?._count._all ?? 0,
    },
    interviewFeedback: {
      draft: feedback.find((r) => r.status === "draft")?._count._all ?? 0,
      submitted: feedback.find((r) => r.status === "submitted")?._count._all ?? 0,
    },
  };
}

router.get("/api/v1/organizations/:id/dashboard", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  // Dashboard is visible to every member role; metrics are scope-limited.
  const range = parse(z.object({ range: rangeSchema }), req.query).range;
  const metrics = ctx.role === "interviewer"
    ? null // interviewers have no analytics grant; dashboard shows their work only
    : await recruitmentMetrics(ctx, range);
  const ids = await visibleJobIds(ctx);
  const jobWhere = { organizationId: ctx.organizationId, ...(ids ? { id: { in: ids } } : {}) };
  const jobs = await db.job.findMany({
    where: jobWhere, include: jobInclude, orderBy: { updatedAt: "desc" }, take: 50,
  });
  const jobIds = jobs.map((j) => j.id);
  const [recent, upcoming, activity] = await Promise.all([
    db.jobApplication.findMany({
      where: { jobId: { in: jobIds }, status: { not: "DRAFT" } },
      include: {
        currentStage: true, assignedTo: { select: { id: true, name: true } },
        tags: { include: { tag: true } }, evidenceSelections: true, documents: true,
        job: { select: { id: true, title: true } },
      },
      orderBy: { submittedAt: "desc" }, take: 10,
    }),
    db.applicationInterview.findMany({
      where: {
        organizationId: ctx.organizationId, jobId: { in: jobIds },
        status: { in: ["scheduled", "reschedule_requested"] },
        scheduledAt: { gte: new Date() },
      },
      include: { application: { select: { id: true, fullName: true, job: { select: { title: true } } } } },
      orderBy: { scheduledAt: "asc" }, take: 10,
    }),
    db.recruitmentAuditLog.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "desc" }, take: 20,
      select: { id: true, action: true, entityType: true, entityId: true, actorId: true, createdAt: true, metadata: true },
    }),
  ]);
  const counts = jobIds.length
    ? await db.jobApplication.groupBy({
        by: ["jobId"], where: { jobId: { in: jobIds }, status: { not: "DRAFT" } },
        _count: { _all: true },
      })
    : [];
  res.json({
    item: {
      role: ctx.role, metrics,
      jobs: jobs.map((j) => ({
        ...jobPublicDto(j), version: j.version, department: j.department,
        applicationCount: counts.find((c) => c.jobId === j.id)?._count._all ?? 0,
      })),
      recentApplications: recent.map((a) => ({
        ...candidateSummaryDto(a, { limitedViewer: ctx.role === "viewer" }),
        jobId: a.job?.id, jobTitle: a.job?.title,
      })),
      upcomingInterviews: upcoming.map((i) => ({
        id: i.id, applicationId: i.applicationId,
        candidateName: i.application.fullName, jobTitle: i.application.job?.title,
        kind: i.kind, type: i.type, scheduledAt: i.scheduledAt,
        timezone: i.timezone, durationMinutes: i.durationMinutes, status: i.status,
      })),
      activity: ctx.role === "viewer" || ctx.role === "interviewer" ? [] : activity,
    },
  });
}));

router.get("/api/v1/organizations/:id/analytics", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const q = parse(z.object({ range: rangeSchema, jobId: z.string().max(200).optional() }), req.query);
  res.json({ item: await recruitmentMetrics(ctx, q.range, q.jobId) });
}));
router.get("/api/v1/organizations/:id/jobs/:jobId/analytics", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const q = parse(z.object({ range: rangeSchema }), req.query);
  res.json({ item: await recruitmentMetrics(ctx, q.range, String(req.params.jobId)) });
}));

// ---------- Pipeline + candidate search ----------
const candidateQuery = z.object({
  q: z.string().max(100).optional().default(""),
  stageKey: z.string().max(60).optional(),
  status: z.string().max(40).optional(),
  tagId: z.string().max(200).optional(),
  assignedToId: z.string().max(200).optional(),
  skill: z.string().max(80).optional(),
  sort: z.enum(["submitted_desc", "submitted_asc", "updated_desc", "name_asc", "stage_entered_asc"])
    .optional().default("submitted_desc"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});
type CandidateQuery = z.infer<typeof candidateQuery>;

async function candidateWhere(ctx: OrgContext, jobId: string, q: CandidateQuery) {
  const pipeline = await ensurePipeline(ctx.organizationId, jobId);
  const where: Record<string, unknown> = {
    jobId, source: "native", status: { not: "DRAFT" },
  };
  if (q.stageKey) {
    const stage = pipeline.stages.find((s) => s.key === q.stageKey);
    if (!stage) throw new ValidationError("STAGE_NOT_FOUND", "Unknown pipeline stage.");
    where.currentStageId = stage.id;
  }
  if (q.status) where.status = q.status;
  if (q.tagId) where.tags = { some: { tagId: q.tagId, organizationId: ctx.organizationId } };
  if (q.assignedToId) where.assignedToId = q.assignedToId;
  if (q.q) {
    where.OR = [
      { fullName: { contains: q.q, mode: "insensitive" } },
      { email: { contains: q.q, mode: "insensitive" } },
    ];
  }
  if (q.skill) {
    // Represented-skill filter only: candidates who included their portfolio
    // and claim the skill, or selected evidence. Absence never proves the
    // candidate lacks the skill (documented in the response note).
    const normalized = q.skill.trim().toLowerCase();
    const portfolios = await db.portfolioSkill.findMany({
      where: { normalizedName: normalized },
      select: { portfolio: { select: { userId: true } } }, take: 1000,
    });
    const userIds = portfolios.map((p) => p.portfolio.userId);
    where.AND = [{
      includePortfolio: true,
      candidateId: { in: userIds.length ? userIds : ["__none__"] },
    }];
  }
  return { pipeline, where };
}
const candidateInclude = {
  currentStage: true,
  assignedTo: { select: { id: true, name: true } },
  tags: { include: { tag: true } },
  evidenceSelections: true,
  documents: true,
};
function candidateOrder(sort: CandidateQuery["sort"]) {
  switch (sort) {
    case "submitted_asc": return [{ submittedAt: "asc" as const }];
    case "updated_desc": return [{ updatedAt: "desc" as const }];
    case "name_asc": return [{ fullName: "asc" as const }];
    case "stage_entered_asc": return [{ stageEnteredAt: "asc" as const }];
    default: return [{ submittedAt: "desc" as const }];
  }
}

router.get("/api/v1/organizations/:id/jobs/:jobId/pipeline", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  const { job } = await requireJobScope(ctx, jobId, "candidates.review");
  const q = parse(candidateQuery.extend({
    limitPerStage: z.coerce.number().int().min(1).max(50).optional().default(20),
  }), req.query);
  const { pipeline, where } = await candidateWhere(ctx, jobId, q);
  const grouped = await db.jobApplication.groupBy({
    by: ["currentStageId"], where: where as never, _count: { _all: true },
  });
  const columns = await Promise.all(pipeline.stages.map(async (stage) => {
    const rows = await db.jobApplication.findMany({
      where: { ...(where as Record<string, unknown>), currentStageId: stage.id } as never,
      include: candidateInclude, orderBy: candidateOrder(q.sort),
      take: q.limitPerStage,
    });
    return {
      stage: {
        id: stage.id, key: stage.key, label: stage.label,
        position: stage.position, kind: stage.kind,
        candidateStatus: stage.candidateStatus, candidateLabel: stage.candidateLabel,
      },
      total: grouped.find((g) => g.currentStageId === stage.id)?._count._all ?? 0,
      candidates: rows.map((a) => candidateSummaryDto(a, { limitedViewer: ctx.role === "viewer" })),
    };
  }));
  res.json({
    item: {
      job: { id: job.id, title: job.title, status: job.status, positions: job.positions },
      pipeline: { id: pipeline.id, name: pipeline.name, version: pipeline.version },
      columns,
      role: ctx.role,
      skillFilterNote: q.skill
        ? "Skill filter matches represented portfolio skills only; candidates without an Aptiverse signal are not shown to lack the skill."
        : null,
    },
  });
}));

// Pipeline configuration: reorder/rename active stages; keys, terminal
// stages and candidate-status mapping are immutable (history stays valid).
router.patch("/api/v1/organizations/:id/jobs/:jobId/pipeline/stages", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  await requireJobScope(ctx, jobId, "jobs.edit");
  requireOrgWritable(ctx);
  const body = parse(z.object({
    stages: z.array(z.object({
      key: z.string().min(1).max(60),
      label: z.string().min(1).max(80),
    })).min(1).max(20),
  }), req.body);
  const pipeline = await ensurePipeline(ctx.organizationId, jobId);
  const active = pipeline.stages.filter((s) => s.kind === "active");
  const terminal = pipeline.stages.filter((s) => s.kind === "terminal");
  if (body.stages.length !== active.length || active.some((s) => !body.stages.find((b) => b.key === s.key)))
    throw new ValidationError("PIPELINE_STAGES_INVALID", "List every active stage exactly once; terminal stages are fixed.");
  await db.$transaction(async (tx) => {
    for (const [i, s] of body.stages.entries()) {
      const stage = active.find((a) => a.key === s.key)!;
      await tx.pipelineStage.update({
        where: { id: stage.id },
        data: { position: 1000 + i, label: cleanText(s.label, 80) },
      });
    }
    for (const [i, s] of body.stages.entries()) {
      const stage = active.find((a) => a.key === s.key)!;
      await tx.pipelineStage.update({ where: { id: stage.id }, data: { position: i } });
    }
    for (const [i, stage] of terminal.entries())
      await tx.pipelineStage.update({ where: { id: stage.id }, data: { position: body.stages.length + i } });
    await tx.recruitmentPipeline.update({
      where: { id: pipeline.id }, data: { version: { increment: 1 } },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "pipeline.configure", entityType: "pipeline", entityId: pipeline.id, metadata: { jobId } });
  });
  const updated = await ensurePipeline(ctx.organizationId, jobId);
  res.json({ item: { id: updated.id, version: updated.version, stages: updated.stages } });
}));

router.get("/api/v1/organizations/:id/jobs/:jobId/candidates", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  await requireJobScope(ctx, jobId, "candidates.review");
  const q = parse(candidateQuery, req.query);
  const { where } = await candidateWhere(ctx, jobId, q);
  const [total, rows] = await Promise.all([
    db.jobApplication.count({ where: where as never }),
    db.jobApplication.findMany({
      where: where as never, include: candidateInclude,
      orderBy: candidateOrder(q.sort),
      skip: (q.page - 1) * q.limit, take: q.limit,
    }),
  ]);
  res.json({
    items: rows.map((a) => candidateSummaryDto(a, { limitedViewer: ctx.role === "viewer" })),
    meta: pageMeta(total, q.page, q.limit),
  });
}));

// ---------- Bulk actions (explicit, bounded, per-item results) ----------
const bulkBody = z.object({
  action: z.enum(["move", "tag", "assign", "reject"]),
  applicationIds: z.array(z.string().min(1).max(200)).min(1).max(50),
  toStageKey: z.string().max(60).optional(),
  tagId: z.string().max(200).optional(),
  tagName: z.string().min(1).max(60).optional(),
  assignedToId: z.string().max(200).nullable().optional(),
  rejectionReasonCode: z.enum(REJECTION_REASONS).optional(),
  candidateNote: z.string().max(2000).optional(),
  internalNote: z.string().max(5000).optional(),
  confirm: z.boolean().optional(),
});
router.post("/api/v1/organizations/:id/jobs/:jobId/candidates/bulk", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  requireOrgWritable(ctx);
  const body = parse(bulkBody, req.body);
  if (body.action === "reject" && body.confirm !== true)
    throw new ValidationError("CONFIRMATION_REQUIRED", "Bulk rejection is a human decision; confirm explicitly.");
  if (body.action === "move" && !body.toStageKey)
    throw new ValidationError("STAGE_REQUIRED", "toStageKey is required for bulk move.");
  const permission = body.action === "tag" || body.action === "assign"
    ? "candidates.review" : "pipeline.move";
  await requireJobScope(ctx, jobId, permission);
  if (ctx.role === "viewer" || ctx.role === "interviewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Bulk actions require recruiter, hiring manager, admin or owner.");
  const ids = [...new Set(body.applicationIds)];
  let tagId = body.tagId;
  if (body.action === "tag") {
    if (body.tagName) {
      assertJobRelatedText(body.tagName, "Tag");
      const normalizedName = body.tagName.trim().toLowerCase();
      const tag = await db.candidateTag.upsert({
        where: { organizationId_normalizedName: { organizationId: ctx.organizationId, normalizedName } },
        update: {}, create: {
          organizationId: ctx.organizationId, name: cleanText(body.tagName, 60),
          normalizedName, createdById: ctx.userId,
        },
      });
      tagId = tag.id;
    }
    if (!tagId) throw new ValidationError("TAG_REQUIRED", "tagId or tagName is required.");
    const tag = await db.candidateTag.findFirst({ where: { id: tagId, organizationId: ctx.organizationId } });
    if (!tag) throw new NotFoundError("TAG_NOT_FOUND", "Tag not found.");
  }
  if (body.action === "assign" && body.assignedToId) {
    const member = await db.organizationMember.findFirst({
      where: { organizationId: ctx.organizationId, userId: body.assignedToId, status: "active" },
    });
    if (!member) throw new ValidationError("ASSIGNEE_NOT_MEMBER", "Assignee must be an active organization member.");
  }
  const results: { applicationId: string; ok: boolean; error?: string }[] = [];
  for (const applicationId of ids) {
    try {
      const app = await requireApplicationAccess(ctx, applicationId, permission);
      if (app.job!.id !== jobId)
        throw new NotFoundError("APPLICATION_NOT_FOUND", "Application is not for this job.");
      if (body.action === "move" || body.action === "reject") {
        await moveApplicationStage({
          ctx, applicationId,
          toStageKey: body.action === "reject" ? "rejected" : body.toStageKey!,
          candidateNote: body.candidateNote, internalNote: body.internalNote,
          rejectionReasonCode: body.rejectionReasonCode,
        });
      } else if (body.action === "tag") {
        await db.$transaction(async (tx) => {
          await tx.applicationTag.upsert({
            where: { applicationId_tagId: { applicationId, tagId: tagId! } },
            update: {}, create: {
              applicationId, tagId: tagId!, organizationId: ctx.organizationId,
              addedById: ctx.userId,
            },
          });
          await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.tag", entityType: "application", entityId: applicationId, metadata: { jobId, tagId } });
        });
      } else {
        await db.$transaction(async (tx) => {
          await tx.jobApplication.update({
            where: { id: applicationId },
            data: { assignedToId: body.assignedToId ?? null, version: { increment: 1 } },
          });
          await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.assign", entityType: "application", entityId: applicationId, metadata: { jobId } });
          if (body.assignedToId && body.assignedToId !== ctx.userId)
            await notifyTx(tx, {
              userId: body.assignedToId, type: "candidate_assigned",
              text: `You were assigned to review a candidate for ${app.job!.title}.`,
              href: `/hire/applications/${applicationId}`,
              dedupeKey: `assign:${applicationId}:${body.assignedToId}:${Date.now()}`,
            });
        });
      }
      results.push({ applicationId, ok: true });
    } catch (err) {
      results.push({
        applicationId, ok: false,
        error: err instanceof Error ? err.message : "Failed",
      });
    }
  }
  await audit({
    organizationId: ctx.organizationId, actorId: ctx.userId,
    action: `candidate.bulk_${body.action}`, entityType: "job", entityId: jobId,
    metadata: {
      requested: ids.length,
      succeeded: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
    },
  });
  res.json({
    item: {
      action: body.action, requested: ids.length,
      succeeded: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length, results,
    },
  });
}));

// Minimal-PII export: no email/phone/resume/notes/evaluations.
router.post("/api/v1/organizations/:id/jobs/:jobId/candidates/export", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  await requireJobScope(ctx, jobId, "export");
  const body = parse(z.object({
    applicationIds: z.array(z.string().min(1).max(200)).max(200).optional(),
  }), req.body ?? {});
  const rows = await db.jobApplication.findMany({
    where: {
      jobId, source: "native", status: { not: "DRAFT" },
      ...(body.applicationIds?.length ? { id: { in: [...new Set(body.applicationIds)] } } : {}),
    },
    include: candidateInclude, orderBy: { submittedAt: "desc" }, take: 200,
  });
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [
    "applicationId,candidateName,stage,status,submittedAt,assignedTo,tags",
    ...rows.map((a) => [
      a.id, esc(a.fullName), a.currentStage?.key ?? "", a.status,
      a.submittedAt?.toISOString() ?? "", esc(a.assignedTo?.name ?? ""),
      esc(a.tags.map((t) => t.tag.name).join("; ")),
    ].join(",")),
  ].join("\n");
  await audit({
    organizationId: ctx.organizationId, actorId: ctx.userId,
    action: "candidate.export", entityType: "job", entityId: jobId,
    metadata: { rows: rows.length },
  });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="candidates-${jobId}.csv"`);
  res.setHeader("Cache-Control", "no-store");
  res.send(csv);
}));

// ---------- Candidate detail / move / decisions ----------
router.get("/api/v1/organizations/:id/applications/:applicationId", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "candidates.review");
  const viewerLimited = ctx.role === "viewer";
  const summary = candidateSummaryDto(app, { limitedViewer: viewerLimited });
  if (viewerLimited) {
    res.json({ item: { ...summary, limited: true, job: app.job } });
    return;
  }
  const [stageHistory, statusHistory, notes, evaluations, interviews, offers, infoRequests, profile, portfolio] =
    await Promise.all([
      db.applicationStageHistory.findMany({
        where: { applicationId: app.id }, orderBy: { createdAt: "asc" }, take: 200,
      }),
      db.applicationStatusHistory.findMany({
        where: { applicationId: app.id }, orderBy: { createdAt: "asc" }, take: 200,
      }),
      db.candidateNote.findMany({
        where: {
          applicationId: app.id,
          OR: [{ visibility: "team" }, { authorId: ctx.userId }],
        },
        include: { author: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" }, take: 100,
      }),
      db.candidateEvaluation.findMany({
        where: {
          applicationId: app.id,
          OR: [{ status: "submitted" }, { evaluatorId: ctx.userId }],
        },
        include: {
          evaluator: { select: { id: true, name: true } },
          results: true,
        },
        orderBy: { createdAt: "desc" }, take: 50,
      }),
      db.applicationInterview.findMany({
        where: { applicationId: app.id },
        include: {
          participants: { include: { user: { select: { id: true, name: true } } } },
          feedback: {
            where: { OR: [{ status: "submitted" }, { authorId: ctx.userId }] },
            include: { author: { select: { id: true, name: true } } },
          },
        },
        orderBy: { scheduledAt: "asc" }, take: 50,
      }),
      ctx.role === "interviewer"
        ? Promise.resolve([])
        : db.jobOffer.findMany({
            where: { applicationId: app.id },
            include: { revisions: { orderBy: { revisionNumber: "desc" } } },
            orderBy: { createdAt: "desc" }, take: 20,
          }),
      db.applicationInformationRequest.findMany({
        where: { applicationId: app.id }, orderBy: { createdAt: "desc" }, take: 20,
      }),
      db.userProfile.findUnique({
        where: { userId: app.candidateId },
        select: { handle: true, headline: true, summary: true, location: true, visibility: true },
      }),
      db.portfolio.findUnique({
        where: { userId: app.candidateId },
        select: { status: true, visibility: true },
      }),
    ]);
  // Live evidence validity: revoked evidence is flagged, never presented as
  // currently verified; the snapshot remains the submission record.
  const evidenceIds = app.evidenceSelections.filter((s) => s.evidenceId).map((s) => s.evidenceId!);
  const liveEvidence = evidenceIds.length
    ? await db.skillEvidence.findMany({
        where: { id: { in: evidenceIds } },
        select: { id: true, shareRevoked: true, visibility: true, criteriaPassed: true, criteriaTotal: true },
      })
    : [];
  const canViewDocs = await canViewApplicationDocuments(ctx, app);
  res.json({
    item: {
      ...summary, limited: false,
      job: app.job,
      candidate: {
        fullName: app.fullName, email: app.email, phone: app.phone,
        location: app.location, coverLetter: app.coverLetter, links: app.links,
        includePortfolio: app.includePortfolio,
      },
      snapshot: app.snapshot ? { createdAt: app.snapshot.createdAt, data: app.snapshot.data } : null,
      currentProfile: app.includePortfolio
        ? {
            profile, portfolioStatus: portfolio?.status ?? null,
            note: "Current profile/portfolio state; compare with the immutable submission snapshot. Live revocation/privacy overrides display.",
          }
        : null,
      answers: app.answers.map((a) => ({
        id: a.id, prompt: a.promptSnapshot, type: a.typeSnapshot, value: a.value,
      })),
      documents: app.documents.map((d) => ({
        id: d.id, kind: d.kind, fileName: d.fileName, mimeType: d.mimeType,
        sizeBytes: d.sizeBytes, createdAt: d.createdAt,
        canDownload: canViewDocs,
      })),
      canViewDocuments: canViewDocs,
      evidenceSelections: app.evidenceSelections.map((s) => {
        const live = liveEvidence.find((e) => e.id === s.evidenceId);
        return {
          id: s.id, kind: s.kind, evidenceId: s.evidenceId,
          projectEnrollmentId: s.projectEnrollmentId, snapshotData: s.snapshotData,
          live: live
            ? {
                shareRevoked: live.shareRevoked, visibility: live.visibility,
                criteriaPassed: live.criteriaPassed, criteriaTotal: live.criteriaTotal,
                validity: live.shareRevoked ? "revoked" : "review-backed",
              }
            : null,
        };
      }),
      stageHistory, statusHistory, notes, evaluations, interviews, offers,
      informationRequests: infoRequests,
      rejectionReasonCode: app.rejectionReasonCode,
    },
  });
}));

const moveBody = z.object({
  toStageKey: z.string().min(1).max(60),
  candidateNote: z.string().max(2000).optional(),
  internalNote: z.string().max(5000).optional(),
  rejectionReasonCode: z.enum(REJECTION_REASONS).optional(),
  version: z.number().int().min(1).optional(),
  confirm: z.boolean().optional(),
});
router.post("/api/v1/organizations/:id/applications/:applicationId/move", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const body = parse(moveBody, req.body);
  if (body.toStageKey === "rejected" && body.confirm !== true)
    throw new ValidationError("CONFIRMATION_REQUIRED", "Rejection is a human decision; confirm explicitly.");
  const item = await moveApplicationStage({
    ctx, applicationId: String(req.params.applicationId),
    toStageKey: body.toStageKey, candidateNote: body.candidateNote,
    internalNote: body.internalNote,
    rejectionReasonCode: body.rejectionReasonCode, version: body.version,
  });
  res.json({ item });
}));

// Human decisions: shortlist / advance / reject / request information.
// Offer + hire have their own gated endpoints (offers module).
router.post("/api/v1/organizations/:id/applications/:applicationId/decision", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(z.object({
    action: z.enum(["shortlist", "advance", "reject", "request_information"]),
    candidateNote: z.string().max(2000).optional(),
    internalNote: z.string().max(5000).optional(),
    rejectionReasonCode: z.enum(REJECTION_REASONS).optional(),
    message: z.string().min(1).max(2000).optional(),
    version: z.number().int().min(1).optional(),
    confirm: z.boolean().optional(),
  }), req.body);
  const applicationId = String(req.params.applicationId);
  if (body.action === "request_information") {
    const app = await requireApplicationAccess(ctx, applicationId, "candidates.review");
    if (ctx.role === "viewer")
      throw new ForbiddenError("PERMISSION_DENIED", "Viewers cannot request information.");
    if (!body.message)
      throw new ValidationError("MESSAGE_REQUIRED", "An information request needs a candidate-visible message.");
    if (["HIRED", "REJECTED", "WITHDRAWN"].includes(app.status))
      throw new ConflictError("APPLICATION_CLOSED", "This application is closed.");
    const item = await db.$transaction(async (tx) => {
      const row = await tx.applicationInformationRequest.create({
        data: {
          organizationId: ctx.organizationId, applicationId,
          requestedById: ctx.userId, message: cleanText(body.message!, 2000),
        },
      });
      await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.request_information", entityType: "application", entityId: applicationId });
      await notifyTx(tx, {
        userId: app.candidateId, type: "information_requested",
        text: `More information was requested for your application to ${app.job!.title}.`,
        href: "/applications", dedupeKey: `info:${row.id}:notify`,
      });
      return row;
    });
    res.status(201).json({ item });
    return;
  }
  if (body.action === "reject" && body.confirm !== true)
    throw new ValidationError("CONFIRMATION_REQUIRED", "Rejection is a human decision; confirm explicitly.");
  let toStageKey = body.action === "shortlist" ? "shortlisted"
    : body.action === "reject" ? "rejected" : "";
  if (body.action === "advance") {
    const app = await requireApplicationAccess(ctx, applicationId, "pipeline.move");
    const pipeline = await ensurePipeline(ctx.organizationId, app.job!.id);
    const currentKey = app.currentStage?.key ?? "applied";
    const active = pipeline.stages.filter((s) => s.kind === "active");
    const idx = active.findIndex((s) => s.key === currentKey);
    if (idx < 0 || idx >= active.length - 1)
      throw new ConflictError("NO_NEXT_STAGE", "There is no next active stage; use offer/hiring actions.");
    toStageKey = active[idx + 1].key;
  }
  const item = await moveApplicationStage({
    ctx, applicationId, toStageKey,
    candidateNote: body.candidateNote, internalNote: body.internalNote,
    rejectionReasonCode: body.rejectionReasonCode, version: body.version,
  });
  res.json({ item });
}));

router.post("/api/v1/organizations/:id/applications/:applicationId/assign", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  if (ctx.role === "viewer" || ctx.role === "interviewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Assigning reviewers requires recruiter, hiring manager, admin or owner.");
  const body = parse(z.object({ userId: z.string().max(200).nullable() }), req.body);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "candidates.review");
  if (body.userId) {
    const member = await db.organizationMember.findFirst({
      where: { organizationId: ctx.organizationId, userId: body.userId, status: "active" },
    });
    if (!member) throw new ValidationError("ASSIGNEE_NOT_MEMBER", "Assignee must be an active organization member.");
  }
  await db.$transaction(async (tx) => {
    await tx.jobApplication.update({
      where: { id: app.id },
      data: { assignedToId: body.userId, version: { increment: 1 } },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.assign", entityType: "application", entityId: app.id, metadata: { jobId: app.job!.id } });
    if (body.userId && body.userId !== ctx.userId)
      await notifyTx(tx, {
        userId: body.userId, type: "candidate_assigned",
        text: `You were assigned to review a candidate for ${app.job!.title}.`,
        href: `/hire/applications/${app.id}`,
        dedupeKey: `assign:${app.id}:${body.userId}:${Date.now()}`,
      });
  });
  res.json({ item: { id: app.id, assignedToId: body.userId } });
}));

// ---------- Notes + tags ----------
router.get("/api/v1/organizations/:id/applications/:applicationId/notes", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "candidates.review");
  if (ctx.role === "viewer") { res.json({ items: [] }); return; }
  const items = await db.candidateNote.findMany({
    where: { applicationId: app.id, OR: [{ visibility: "team" }, { authorId: ctx.userId }] },
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" }, take: 100,
  });
  res.json({ items });
}));
router.post("/api/v1/organizations/:id/applications/:applicationId/notes", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "notes.manage");
  const body = parse(z.object({
    body: z.string().min(1).max(5000),
    visibility: z.enum(["team", "private"]).optional().default("team"),
  }), req.body);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "notes.manage");
  const item = await db.$transaction(async (tx) => {
    const row = await tx.candidateNote.create({
      data: {
        organizationId: ctx.organizationId, applicationId: app.id,
        authorId: ctx.userId, body: cleanText(body.body, 5000),
        visibility: body.visibility,
      },
      include: { author: { select: { id: true, name: true } } },
    });
    // Audit records existence only — never note content.
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.note_create", entityType: "application", entityId: app.id, metadata: { visibility: body.visibility } });
    return row;
  });
  res.status(201).json({ item });
}));
router.patch("/api/v1/organizations/:id/notes/:noteId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(z.object({
    body: z.string().min(1).max(5000).optional(),
    visibility: z.enum(["team", "private"]).optional(),
  }), req.body);
  const note = await db.candidateNote.findFirst({
    where: { id: String(req.params.noteId), organizationId: ctx.organizationId },
  });
  if (!note) throw new NotFoundError("NOTE_NOT_FOUND", "Note not found.");
  if (note.authorId !== ctx.userId)
    throw new ForbiddenError("NOTE_AUTHOR_ONLY", "Only the note author can edit it.");
  const item = await db.candidateNote.update({
    where: { id: note.id },
    data: {
      ...(body.body ? { body: cleanText(body.body, 5000) } : {}),
      ...(body.visibility ? { visibility: body.visibility } : {}),
    },
  });
  await audit({ organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.note_update", entityType: "application", entityId: note.applicationId });
  res.json({ item });
}));
router.delete("/api/v1/organizations/:id/notes/:noteId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const note = await db.candidateNote.findFirst({
    where: { id: String(req.params.noteId), organizationId: ctx.organizationId },
  });
  if (!note) throw new NotFoundError("NOTE_NOT_FOUND", "Note not found.");
  if (note.authorId !== ctx.userId)
    throw new ForbiddenError("NOTE_AUTHOR_ONLY", "Only the note author can delete it.");
  await db.candidateNote.delete({ where: { id: note.id } });
  await audit({ organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.note_delete", entityType: "application", entityId: note.applicationId });
  res.status(204).send();
}));

router.get("/api/v1/organizations/:id/tags", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const items = await db.candidateTag.findMany({
    where: { organizationId: ctx.organizationId },
    include: { _count: { select: { applications: true } } },
    orderBy: { name: "asc" }, take: 200,
  });
  res.json({ items: items.map((t) => ({ id: t.id, name: t.name, color: t.color, applicationCount: t._count.applications })) });
}));
router.post("/api/v1/organizations/:id/tags", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  if (ctx.role === "viewer" || ctx.role === "interviewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Creating tags requires recruiter, hiring manager, admin or owner.");
  const body = parse(z.object({
    name: z.string().min(1).max(60),
    color: z.enum(["slate", "blue", "green", "amber", "red", "purple"]).optional().default("slate"),
  }), req.body);
  assertJobRelatedText(body.name, "Tag");
  try {
    const item = await db.candidateTag.create({
      data: {
        organizationId: ctx.organizationId, name: cleanText(body.name, 60),
        normalizedName: body.name.trim().toLowerCase(), color: body.color,
        createdById: ctx.userId,
      },
    });
    res.status(201).json({ item });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("TAG_EXISTS", "Tag already exists.");
    throw err;
  }
}));
router.post("/api/v1/organizations/:id/applications/:applicationId/tags", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  if (ctx.role === "viewer" || ctx.role === "interviewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Tagging requires recruiter, hiring manager, admin or owner.");
  const body = parse(z.object({ tagId: z.string().min(1).max(200) }), req.body);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "candidates.review");
  const tag = await db.candidateTag.findFirst({ where: { id: body.tagId, organizationId: ctx.organizationId } });
  if (!tag) throw new NotFoundError("TAG_NOT_FOUND", "Tag not found.");
  await db.$transaction(async (tx) => {
    await tx.applicationTag.upsert({
      where: { applicationId_tagId: { applicationId: app.id, tagId: tag.id } },
      update: {}, create: {
        applicationId: app.id, tagId: tag.id,
        organizationId: ctx.organizationId, addedById: ctx.userId,
      },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.tag", entityType: "application", entityId: app.id, metadata: { tagId: tag.id } });
  });
  res.status(201).json({ item: { applicationId: app.id, tagId: tag.id } });
}));
router.delete("/api/v1/organizations/:id/applications/:applicationId/tags/:tagId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  if (ctx.role === "viewer" || ctx.role === "interviewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Tagging requires recruiter, hiring manager, admin or owner.");
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "candidates.review");
  await db.applicationTag.deleteMany({
    where: { applicationId: app.id, tagId: String(req.params.tagId), organizationId: ctx.organizationId },
  });
  await audit({ organizationId: ctx.organizationId, actorId: ctx.userId, action: "candidate.untag", entityType: "application", entityId: app.id });
  res.status(204).send();
}));

// ---------- Evaluation criteria + scorecards ----------
router.get("/api/v1/organizations/:id/jobs/:jobId/evaluation-criteria", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  await requireJobScope(ctx, jobId, "candidates.review");
  await ensurePipeline(ctx.organizationId, jobId);
  const items = await db.evaluationCriterion.findMany({
    where: { jobId, organizationId: ctx.organizationId, active: true },
    orderBy: { position: "asc" },
  });
  res.json({ items });
}));
const criterionBody = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(1000).optional().default(""),
  weight: z.number().int().min(1).max(10).optional().default(1),
  maxScore: z.number().int().min(1).max(10).optional().default(5),
  position: z.number().int().min(0).max(100).optional(),
});
router.post("/api/v1/organizations/:id/jobs/:jobId/evaluation-criteria", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  requireOrgWritable(ctx);
  if (!["owner", "admin", "recruiter", "hiring_manager"].includes(ctx.role))
    throw new ForbiddenError("PERMISSION_DENIED", "Criteria are managed by owner/admin/recruiter/hiring manager.");
  await requireJobScope(ctx, jobId, "candidates.review");
  const body = parse(criterionBody, req.body);
  assertJobRelatedText(body.name, "Evaluation criterion");
  const count = await db.evaluationCriterion.count({ where: { jobId, active: true } });
  if (count >= 12) throw new ValidationError("CRITERIA_LIMIT", "At most 12 active criteria per job.");
  const item = await db.evaluationCriterion.create({
    data: {
      organizationId: ctx.organizationId, jobId, name: cleanText(body.name, 120),
      description: cleanText(body.description, 1000), weight: body.weight,
      maxScore: body.maxScore, position: body.position ?? count,
    },
  });
  await audit({ organizationId: ctx.organizationId, actorId: ctx.userId, action: "evaluation.criterion_create", entityType: "job", entityId: jobId });
  res.status(201).json({ item });
}));
router.patch("/api/v1/organizations/:id/evaluation-criteria/:criterionId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  if (!["owner", "admin", "recruiter", "hiring_manager"].includes(ctx.role))
    throw new ForbiddenError("PERMISSION_DENIED", "Criteria are managed by owner/admin/recruiter/hiring manager.");
  const body = parse(criterionBody.partial().extend({ active: z.boolean().optional() }), req.body);
  if (body.name) assertJobRelatedText(body.name, "Evaluation criterion");
  const criterion = await db.evaluationCriterion.findFirst({
    where: { id: String(req.params.criterionId), organizationId: ctx.organizationId },
  });
  if (!criterion) throw new NotFoundError("CRITERION_NOT_FOUND", "Criterion not found.");
  if (criterion.jobId) await requireJobScope(ctx, criterion.jobId, "candidates.review");
  const item = await db.evaluationCriterion.update({
    where: { id: criterion.id },
    data: {
      ...(body.name ? { name: cleanText(body.name, 120) } : {}),
      ...(body.description !== undefined ? { description: cleanText(body.description, 1000) } : {}),
      ...(body.weight !== undefined ? { weight: body.weight } : {}),
      ...(body.maxScore !== undefined ? { maxScore: body.maxScore } : {}),
      ...(body.position !== undefined ? { position: body.position } : {}),
      ...(body.active !== undefined ? { active: body.active } : {}),
    },
  });
  res.json({ item });
}));
router.delete("/api/v1/organizations/:id/evaluation-criteria/:criterionId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  if (!["owner", "admin", "recruiter", "hiring_manager"].includes(ctx.role))
    throw new ForbiddenError("PERMISSION_DENIED", "Criteria are managed by owner/admin/recruiter/hiring manager.");
  const criterion = await db.evaluationCriterion.findFirst({
    where: { id: String(req.params.criterionId), organizationId: ctx.organizationId },
  });
  if (!criterion) throw new NotFoundError("CRITERION_NOT_FOUND", "Criterion not found.");
  if (criterion.jobId) await requireJobScope(ctx, criterion.jobId, "candidates.review");
  // Soft-deactivate: submitted scorecards keep their criterion snapshots.
  await db.evaluationCriterion.update({ where: { id: criterion.id }, data: { active: false } });
  res.status(204).send();
}));

const evaluationBody = z.object({
  recommendation: z.enum(["strong_yes", "yes", "mixed", "no", "strong_no"]).nullable().optional(),
  summary: z.string().max(5000).optional().default(""),
  strengths: z.string().max(5000).optional().default(""),
  concerns: z.string().max(5000).optional().default(""),
  clarification: z.string().max(5000).optional().default(""),
  evidenceRefs: z.array(z.string().max(200)).max(20).optional(),
  results: z.array(z.object({
    criterionId: z.string().max(200).optional(),
    criterionName: z.string().min(1).max(120),
    score: z.number().int().min(0).max(10),
    maxScore: z.number().int().min(1).max(10).optional().default(5),
    comment: z.string().max(2000).optional().default(""),
  })).max(12).optional().default([]),
});
function overallScore(results: { score: number; maxScore: number }[], weights: Map<string, number>, names: string[]) {
  if (!results.length) return null;
  let weighted = 0; let totalWeight = 0;
  results.forEach((r, i) => {
    const w = weights.get(names[i]) ?? 1;
    weighted += (r.score / r.maxScore) * w;
    totalWeight += w;
  });
  return totalWeight ? Math.round((weighted / totalWeight) * 1000) / 10 : null;
}

router.get("/api/v1/organizations/:id/applications/:applicationId/evaluations", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "candidates.review");
  if (ctx.role === "viewer") { res.json({ items: [] }); return; }
  const items = await db.candidateEvaluation.findMany({
    where: { applicationId: app.id, OR: [{ status: "submitted" }, { evaluatorId: ctx.userId }] },
    include: { evaluator: { select: { id: true, name: true } }, results: true },
    orderBy: { createdAt: "desc" }, take: 50,
  });
  res.json({ items });
}));
router.post("/api/v1/organizations/:id/applications/:applicationId/evaluations", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "evaluations.submit");
  const body = parse(evaluationBody, req.body);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "evaluations.submit");
  const criteria = await db.evaluationCriterion.findMany({
    where: { jobId: app.job!.id, active: true },
  });
  const weights = new Map(criteria.map((c) => [c.name, c.weight]));
  for (const r of body.results) {
    if (r.score > r.maxScore)
      throw new ValidationError("SCORE_RANGE", `Score exceeds max for ${r.criterionName}.`);
    assertJobRelatedText(r.criterionName, "Evaluation criterion");
  }
  const selectedEvidence = new Set(app.evidenceSelections.map((s) => s.evidenceId).filter(Boolean));
  const evidenceRefs = (body.evidenceRefs ?? []).filter((id) => selectedEvidence.has(id));
  if ((body.evidenceRefs ?? []).length !== evidenceRefs.length)
    throw new ValidationError("EVIDENCE_NOT_SELECTED", "Evidence references must be material the candidate selected for this application.");
  const existingDraft = await db.candidateEvaluation.findFirst({
    where: { applicationId: app.id, evaluatorId: ctx.userId, status: "draft" },
  });
  const submittedCount = await db.candidateEvaluation.count({
    where: { applicationId: app.id, evaluatorId: ctx.userId, status: "submitted" },
  });
  const item = await db.$transaction(async (tx) => {
    const data = {
      organizationId: ctx.organizationId, applicationId: app.id, jobId: app.job!.id,
      evaluatorId: ctx.userId, recommendation: body.recommendation ?? null,
      summary: cleanText(body.summary, 5000), strengths: cleanText(body.strengths, 5000),
      concerns: cleanText(body.concerns, 5000), clarification: cleanText(body.clarification, 5000),
      evidenceRefs: evidenceRefs as never,
      overallScore: overallScore(body.results, weights, body.results.map((r) => r.criterionName)),
    };
    const row = existingDraft
      ? await tx.candidateEvaluation.update({ where: { id: existingDraft.id }, data })
      : await tx.candidateEvaluation.create({
          data: { ...data, version: submittedCount + 1 },
        });
    await tx.evaluationCriterionResult.deleteMany({ where: { evaluationId: row.id } });
    if (body.results.length)
      await tx.evaluationCriterionResult.createMany({
        data: body.results.map((r) => ({
          evaluationId: row.id,
          criterionId: criteria.find((c) => c.id === r.criterionId || c.name === r.criterionName)?.id ?? null,
          criterionName: cleanText(r.criterionName, 120), score: r.score,
          maxScore: r.maxScore, comment: cleanText(r.comment, 2000),
        })),
      });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "evaluation.draft_save", entityType: "application", entityId: app.id });
    return tx.candidateEvaluation.findUniqueOrThrow({
      where: { id: row.id }, include: { results: true },
    });
  });
  res.status(existingDraft ? 200 : 201).json({ item });
}));
router.patch("/api/v1/organizations/:id/evaluations/:evaluationId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(evaluationBody.partial(), req.body);
  const evaluation = await db.candidateEvaluation.findFirst({
    where: { id: String(req.params.evaluationId), organizationId: ctx.organizationId },
  });
  if (!evaluation) throw new NotFoundError("EVALUATION_NOT_FOUND", "Evaluation not found.");
  if (evaluation.evaluatorId !== ctx.userId)
    throw new ForbiddenError("EVALUATION_AUTHOR_ONLY", "Only the evaluator can edit this scorecard.");
  if (evaluation.status === "submitted")
    throw new ConflictError("EVALUATION_IMMUTABLE", "Submitted evaluations are immutable; create a new version instead.");
  const item = await db.candidateEvaluation.update({
    where: { id: evaluation.id },
    data: {
      ...(body.recommendation !== undefined ? { recommendation: body.recommendation } : {}),
      ...(body.summary !== undefined ? { summary: cleanText(body.summary, 5000) } : {}),
      ...(body.strengths !== undefined ? { strengths: cleanText(body.strengths, 5000) } : {}),
      ...(body.concerns !== undefined ? { concerns: cleanText(body.concerns, 5000) } : {}),
      ...(body.clarification !== undefined ? { clarification: cleanText(body.clarification, 5000) } : {}),
    },
    include: { results: true },
  });
  res.json({ item });
}));
router.post("/api/v1/organizations/:id/evaluations/:evaluationId/submit", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "evaluations.submit");
  const evaluation = await db.candidateEvaluation.findFirst({
    where: { id: String(req.params.evaluationId), organizationId: ctx.organizationId },
    include: { results: true },
  });
  if (!evaluation) throw new NotFoundError("EVALUATION_NOT_FOUND", "Evaluation not found.");
  if (evaluation.evaluatorId !== ctx.userId)
    throw new ForbiddenError("EVALUATION_AUTHOR_ONLY", "Only the evaluator can submit this scorecard.");
  if (evaluation.status === "submitted") {
    res.json({ item: evaluation, idempotent: true });
    return;
  }
  if (!evaluation.recommendation || evaluation.results.length === 0)
    throw new ValidationError("EVALUATION_INCOMPLETE", "A recommendation and at least one criterion score are required to submit.");
  const item = await db.$transaction(async (tx) => {
    const row = await tx.candidateEvaluation.update({
      where: { id: evaluation.id },
      data: { status: "submitted", submittedAt: new Date() },
      include: { results: true },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "evaluation.submit", entityType: "application", entityId: evaluation.applicationId });
    await notifyTeamTx(tx, {
      organizationId: ctx.organizationId, jobId: evaluation.jobId,
      type: "evaluation_submitted",
      text: "A candidate evaluation was submitted.",
      href: `/hire/applications/${evaluation.applicationId}`,
      dedupeBase: `evaluation:${evaluation.id}:submitted`,
      excludeUserId: ctx.userId,
    });
    return row;
  });
  res.json({ item, idempotent: false });
}));
router.get("/api/v1/organizations/:id/evaluations", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  if (ctx.role === "viewer") { res.json({ items: [] }); return; }
  const ids = await visibleJobIds(ctx);
  const items = await db.candidateEvaluation.findMany({
    where: {
      organizationId: ctx.organizationId,
      ...(ids ? { jobId: { in: ids } } : {}),
      OR: [{ status: "submitted" }, { evaluatorId: ctx.userId }],
    },
    include: {
      evaluator: { select: { id: true, name: true } },
      application: { select: { id: true, fullName: true, job: { select: { title: true } } } },
    },
    orderBy: { updatedAt: "desc" }, take: 50,
  });
  res.json({ items });
}));

// ---------- Hiring team ----------
router.get("/api/v1/organizations/:id/jobs/:jobId/team", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  await requireJobScope(ctx, jobId, "candidates.review");
  const team = await db.hiringTeamMember.findMany({
    where: { jobId, organizationId: ctx.organizationId, status: "active" },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const workload = await Promise.all(team.map(async (t) => {
    const [assigned, evaluations, interviews] = await Promise.all([
      db.jobApplication.count({ where: { jobId, assignedToId: t.userId, status: { notIn: ["DRAFT", "HIRED", "REJECTED", "WITHDRAWN"] } } }),
      db.candidateEvaluation.count({ where: { jobId, evaluatorId: t.userId, status: "submitted" } }),
      db.interviewParticipant.count({
        where: { userId: t.userId, interview: { jobId, status: "scheduled", scheduledAt: { gte: new Date() } } },
      }),
    ]);
    const member = await db.organizationMember.findFirst({
      where: { organizationId: ctx.organizationId, userId: t.userId, status: "active" },
      select: { role: true },
    });
    return {
      id: t.id, userId: t.userId, name: t.user.name, teamRole: t.teamRole,
      organizationRole: member?.role ?? null,
      canViewDocuments: t.canViewDocuments, status: t.status,
      workload: { assignedCandidates: assigned, submittedEvaluations: evaluations, upcomingInterviews: interviews },
    };
  }));
  res.json({ items: workload });
}));
const teamBody = z.object({
  userId: z.string().min(1).max(200),
  teamRole: z.enum(["lead", "recruiter", "hiring_manager", "interviewer", "viewer"]).optional().default("interviewer"),
  canViewDocuments: z.boolean().optional().default(false),
});
function assertTeamManageScope(ctx: OrgContext, teamRole: string) {
  if (ctx.role === "recruiter" && ["lead", "hiring_manager"].includes(teamRole))
    throw new ForbiddenError("TEAM_SCOPE_LIMITED", "Recruiters cannot assign lead/hiring-manager team roles.");
  if (ctx.role === "hiring_manager" && !["interviewer", "viewer"].includes(teamRole))
    throw new ForbiddenError("TEAM_SCOPE_LIMITED", "Hiring managers can add interviewer/viewer team members only.");
}
router.post("/api/v1/organizations/:id/jobs/:jobId/team", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  requireOrgWritable(ctx);
  await requireJobScope(ctx, jobId, "team.manage");
  const body = parse(teamBody, req.body);
  assertTeamManageScope(ctx, body.teamRole);
  const member = await db.organizationMember.findFirst({
    where: { organizationId: ctx.organizationId, userId: body.userId, status: "active" },
  });
  if (!member)
    throw new ValidationError("TEAM_MEMBER_NOT_IN_ORG", "Hiring-team members must be active organization members. Invite them first.");
  const item = await db.$transaction(async (tx) => {
    const row = await tx.hiringTeamMember.upsert({
      where: { jobId_userId: { jobId, userId: body.userId } },
      update: { teamRole: body.teamRole, canViewDocuments: body.canViewDocuments, status: "active" },
      create: {
        organizationId: ctx.organizationId, jobId, userId: body.userId,
        teamRole: body.teamRole, canViewDocuments: body.canViewDocuments,
        addedById: ctx.userId,
      },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "team.add", entityType: "job", entityId: jobId, metadata: { teamRole: body.teamRole } });
    return row;
  });
  res.status(201).json({ item });
}));
router.patch("/api/v1/organizations/:id/jobs/:jobId/team/:teamMemberId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  requireOrgWritable(ctx);
  await requireJobScope(ctx, jobId, "team.manage");
  const body = parse(teamBody.partial().omit({ userId: true }), req.body);
  if (body.teamRole) assertTeamManageScope(ctx, body.teamRole);
  const existing = await db.hiringTeamMember.findFirst({
    where: { id: String(req.params.teamMemberId), jobId, organizationId: ctx.organizationId },
  });
  if (!existing) throw new NotFoundError("TEAM_MEMBER_NOT_FOUND", "Team member not found.");
  assertTeamManageScope(ctx, existing.teamRole);
  const item = await db.hiringTeamMember.update({
    where: { id: existing.id },
    data: {
      ...(body.teamRole ? { teamRole: body.teamRole } : {}),
      ...(body.canViewDocuments !== undefined ? { canViewDocuments: body.canViewDocuments } : {}),
    },
  });
  await audit({ organizationId: ctx.organizationId, actorId: ctx.userId, action: "team.update", entityType: "job", entityId: jobId });
  res.json({ item });
}));
router.delete("/api/v1/organizations/:id/jobs/:jobId/team/:teamMemberId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const jobId = String(req.params.jobId);
  requireOrgWritable(ctx);
  await requireJobScope(ctx, jobId, "team.manage");
  const existing = await db.hiringTeamMember.findFirst({
    where: { id: String(req.params.teamMemberId), jobId, organizationId: ctx.organizationId, status: "active" },
  });
  if (!existing) throw new NotFoundError("TEAM_MEMBER_NOT_FOUND", "Team member not found.");
  assertTeamManageScope(ctx, existing.teamRole);
  await db.$transaction(async (tx) => {
    await tx.hiringTeamMember.update({ where: { id: existing.id }, data: { status: "removed" } });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "team.remove", entityType: "job", entityId: jobId });
  });
  res.status(204).send();
}));

// ---------- Activity + audit ----------
router.get("/api/v1/organizations/:id/activity", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  if (ctx.role === "viewer" || ctx.role === "interviewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Activity is limited to owner/admin/recruiter/hiring manager.");
  const { limit } = pagination(req.query as Record<string, unknown>);
  const rows = await db.recruitmentAuditLog.findMany({
    where: { organizationId: ctx.organizationId },
    orderBy: { createdAt: "desc" }, take: Math.min(limit, 50),
    select: { id: true, action: true, entityType: true, entityId: true, actorId: true, createdAt: true, metadata: true },
  });
  let items = rows;
  if (ctx.role === "hiring_manager") {
    const ids = (await visibleJobIds(ctx)) ?? [];
    items = rows.filter((r) => {
      const meta = (r.metadata ?? {}) as Record<string, unknown>;
      return ids.includes(String(meta.jobId ?? "")) || ids.includes(r.entityId);
    });
  }
  res.json({ items });
}));
router.get("/api/v1/organizations/:id/audit", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  if (!["owner", "admin"].includes(ctx.role))
    throw new ForbiddenError("PERMISSION_DENIED", "Audit log is restricted to organization owner/admin.");
  const { page, limit, skip } = pagination(req.query as Record<string, unknown>);
  const [total, items] = await Promise.all([
    db.recruitmentAuditLog.count({ where: { organizationId: ctx.organizationId } }),
    db.recruitmentAuditLog.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "desc" }, skip, take: limit,
    }),
  ]);
  res.json({ items, meta: pageMeta(total, page, limit) });
}));

export { stageDef };
