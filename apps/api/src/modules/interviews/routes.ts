import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError,
} from "../../shared/errors.js";
import { assertSafeUrl, cleanText, notifyTx } from "../jobs/core.js";
import {
  audit, auditTx, ensurePipeline, notifyTeamTx, requireApplicationAccess,
  requireJobScope, requireOrgContext, requireOrgWritable,
  requirePermission, stageKeyForStatus, visibleJobIds, type OrgContext,
} from "../recruitment/core.js";

// B06 interviews: scheduling CRUD, participants, conflict detection,
// private feedback. No external calendar integration and no generated
// meeting links — meeting URLs are recruiter-supplied and validated.

export const router = Router();

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success)
    throw new ValidationError("VALIDATION_ERROR", "Validation failed.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  return r.data;
}
const KINDS = ["screening", "technical", "hr", "panel", "assessment_review", "final"] as const;
const interviewBody = z.object({
  title: z.string().max(200).optional().default(""),
  kind: z.enum(KINDS).optional().default("technical"),
  scheduledAt: z.string().datetime(),
  timezone: z.string().min(1).max(60).optional().default("Asia/Kolkata"),
  durationMinutes: z.number().int().min(5).max(480).optional().default(60),
  type: z.enum(["video", "phone", "on-site"]).optional().default("video"),
  location: z.string().max(300).nullable().optional(),
  meetingUrl: z.string().max(1000).nullable().optional(),
  instructions: z.string().max(3000).nullable().optional(),
  participantIds: z.array(z.string().min(1).max(200)).max(20).optional().default([]),
  confirmConflict: z.boolean().optional().default(false),
});
function assertTimezone(tz: string) {
  try {
    Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    throw new ValidationError("INVALID_TIMEZONE", `Unknown timezone: ${tz}`);
  }
}
function interviewDto(i: {
  id: string; applicationId: string; organizationId: string | null;
  jobId: string | null; title: string; kind: string; scheduledAt: Date;
  timezone: string; durationMinutes: number; type: string;
  location: string | null; meetingUrl: string | null;
  instructions: string | null; status: string;
  rescheduleRequestedAt: Date | null; rescheduleReason: string | null;
  version: number; createdAt: Date; updatedAt: Date;
  participants?: { id: string; userId: string; role: string; status: string; user: { name: string } }[];
  application?: { fullName: string; job: { id: string; title: string } | null };
}) {
  return {
    id: i.id, applicationId: i.applicationId, organizationId: i.organizationId,
    jobId: i.jobId, title: i.title, kind: i.kind, scheduledAt: i.scheduledAt,
    timezone: i.timezone, durationMinutes: i.durationMinutes, type: i.type,
    location: i.location, meetingUrl: i.meetingUrl,
    instructions: i.instructions, status: i.status,
    rescheduleRequestedAt: i.rescheduleRequestedAt,
    rescheduleReason: i.rescheduleReason, version: i.version,
    createdAt: i.createdAt, updatedAt: i.updatedAt,
    participants: (i.participants ?? []).map((p) => ({
      id: p.id, userId: p.userId, name: p.user.name, role: p.role, status: p.status,
    })),
    ...(i.application
      ? { candidateName: i.application.fullName, job: i.application.job }
      : {}),
  };
}
const interviewInclude = {
  participants: { include: { user: { select: { name: true } } } },
  application: {
    select: { fullName: true, job: { select: { id: true, title: true } } },
  },
};

async function loadOrgInterview(ctx: OrgContext, interviewId: string) {
  const interview = await db.applicationInterview.findFirst({
    where: { id: interviewId, organizationId: ctx.organizationId },
    include: interviewInclude,
  });
  if (!interview) throw new NotFoundError("INTERVIEW_NOT_FOUND", "Interview not found.");
  return interview;
}
async function assertInterviewScope(ctx: OrgContext, interview: { jobId: string | null; applicationId: string }, permission: "interviews.schedule" | "candidates.review") {
  if (ctx.role === "owner" || ctx.role === "admin" || ctx.role === "recruiter") return;
  if (interview.jobId) {
    await requireJobScope(ctx, interview.jobId, permission === "interviews.schedule" ? "interviews.schedule" : "candidates.review")
      .catch(async (err) => {
        // Interview participants may read their interview without team scope.
        const participant = await db.interviewParticipant.findFirst({
          where: { userId: ctx.userId, interview: { applicationId: interview.applicationId } },
        });
        if (!participant) throw err;
      });
  }
}
async function findConflicts(
  candidateId: string, participantIds: string[],
  start: Date, durationMinutes: number, excludeInterviewId?: string,
) {
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const windowStart = new Date(start.getTime() - 480 * 60_000);
  const rows = await db.applicationInterview.findMany({
    where: {
      status: { in: ["scheduled", "reschedule_requested"] },
      scheduledAt: { gte: windowStart, lt: end },
      ...(excludeInterviewId ? { id: { not: excludeInterviewId } } : {}),
      OR: [
        { application: { candidateId } },
        ...(participantIds.length
          ? [{ participants: { some: { userId: { in: participantIds } } } }]
          : []),
      ],
    },
    select: { id: true, scheduledAt: true, durationMinutes: true },
    take: 50,
  });
  return rows.filter((r) => {
    const rEnd = r.scheduledAt.getTime() + r.durationMinutes * 60_000;
    return r.scheduledAt < end && rEnd > start.getTime();
  });
}
async function validateParticipants(ctx: OrgContext, participantIds: string[]) {
  const ids = [...new Set(participantIds)];
  if (!ids.length) return ids;
  const members = await db.organizationMember.findMany({
    where: { organizationId: ctx.organizationId, userId: { in: ids }, status: "active" },
    select: { userId: true },
  });
  if (members.length !== ids.length)
    throw new ValidationError("PARTICIPANT_NOT_MEMBER", "Interview participants must be active organization members.");
  return ids;
}
const STAGE_FOR_KIND: Record<string, string> = {
  screening: "screening", technical: "technical_interview",
  panel: "technical_interview", assessment_review: "technical_interview",
  hr: "hr_interview", final: "hr_interview",
};

router.post("/api/v1/organizations/:id/applications/:applicationId/interviews", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "interviews.schedule");
  const body = parse(interviewBody, req.body);
  assertTimezone(body.timezone);
  const scheduledAt = new Date(body.scheduledAt);
  if (scheduledAt <= new Date())
    throw new ValidationError("INTERVIEW_IN_PAST", "Interviews must be scheduled in the future (UTC).");
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "interviews.schedule");
  const stageKey = app.currentStage?.key ?? stageKeyForStatus(app.status);
  if (!["shortlisted", "technical_assessment", "technical_interview", "hr_interview", "screening"].includes(stageKey))
    throw new ConflictError("APPLICATION_NOT_SHORTLISTED", "Shortlist the candidate before scheduling an interview.");
  const meetingUrl = assertSafeUrl(body.meetingUrl, "meetingUrl");
  const participantIds = await validateParticipants(ctx, body.participantIds);
  const conflicts = await findConflicts(app.candidateId, participantIds, scheduledAt, body.durationMinutes);
  if (conflicts.length && !body.confirmConflict)
    throw new ConflictError("INTERVIEW_CONFLICT", "Candidate or a participant has an overlapping interview. Confirm to schedule anyway.", {
      conflicts: conflicts.map((c) => ({ id: c.id, scheduledAt: c.scheduledAt })),
    });
  const pipeline = await ensurePipeline(ctx.organizationId, app.job!.id);
  const targetStage = pipeline.stages.find((s) => s.key === STAGE_FOR_KIND[body.kind]);
  const interview = await db.$transaction(async (tx) => {
    const created = await tx.applicationInterview.create({
      data: {
        applicationId: app.id, organizationId: ctx.organizationId, jobId: app.job!.id,
        title: cleanText(body.title, 200), kind: body.kind, scheduledAt,
        timezone: body.timezone, durationMinutes: body.durationMinutes,
        type: body.type,
        location: body.location ? cleanText(body.location, 300) : null,
        meetingUrl,
        instructions: body.instructions ? cleanText(body.instructions, 3000) : null,
        status: "scheduled", createdById: ctx.userId,
      },
    });
    if (participantIds.length)
      await tx.interviewParticipant.createMany({
        data: participantIds.map((userId) => ({ interviewId: created.id, userId })),
      });
    await tx.interviewHistory.create({
      data: { organizationId: ctx.organizationId, interviewId: created.id, action: "scheduled", actorId: ctx.userId },
    });
    // Sync pipeline stage + candidate status with the real interview record.
    const currentPos = pipeline.stages.find((s) => s.key === stageKey)?.position ?? 0;
    if (targetStage && targetStage.position >= currentPos && app.status !== "INTERVIEW_SCHEDULED") {
      const count = await tx.jobApplication.updateMany({
        where: { id: app.id, status: app.status, version: app.version },
        data: {
          status: "INTERVIEW_SCHEDULED", currentStageId: targetStage.id,
          stageEnteredAt: new Date(), version: { increment: 1 },
        },
      });
      if (count.count) {
        await tx.applicationStageHistory.create({
          data: {
            organizationId: ctx.organizationId, applicationId: app.id,
            fromStageId: app.currentStageId, toStageId: targetStage.id,
            fromStageKey: stageKey, toStageKey: targetStage.key, actorId: ctx.userId,
            dedupeKey: `stage:${app.id}:interview:${created.id}`,
          },
        });
        await tx.applicationStatusHistory.create({
          data: {
            applicationId: app.id, fromStatus: app.status,
            toStatus: "INTERVIEW_SCHEDULED", actorId: ctx.userId,
            actorKind: "organization",
            dedupeKey: `app:${app.id}:interview:${created.id}`,
          },
        });
      }
    } else if (targetStage && targetStage.position > currentPos) {
      await tx.jobApplication.updateMany({
        where: { id: app.id, version: app.version },
        data: { currentStageId: targetStage.id, stageEnteredAt: new Date(), version: { increment: 1 } },
      });
      await tx.applicationStageHistory.create({
        data: {
          organizationId: ctx.organizationId, applicationId: app.id,
          fromStageId: app.currentStageId, toStageId: targetStage.id,
          fromStageKey: stageKey, toStageKey: targetStage.key, actorId: ctx.userId,
          dedupeKey: `stage:${app.id}:interview:${created.id}`,
        },
      });
    }
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "interview.schedule", entityType: "interview", entityId: created.id, metadata: { jobId: app.job!.id, kind: body.kind } });
    await notifyTx(tx, {
      userId: app.candidateId, type: "interview_scheduled",
      text: `Interview scheduled for ${app.job!.title}.`,
      href: "/applications", dedupeKey: `interview:${created.id}:notify`,
    });
    for (const userId of participantIds.filter((id) => id !== ctx.userId))
      await notifyTx(tx, {
        userId, type: "interview_participant",
        text: `You are interviewing a candidate for ${app.job!.title}.`,
        href: `/hire/applications/${app.id}`,
        dedupeKey: `interview:${created.id}:participant:${userId}`,
      });
    return tx.applicationInterview.findUniqueOrThrow({
      where: { id: created.id }, include: interviewInclude,
    });
  });
  res.status(201).json({ item: interviewDto(interview) });
}));

router.get("/api/v1/organizations/:id/interviews", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const q = parse(z.object({
    jobId: z.string().max(200).optional(),
    status: z.string().max(40).optional(),
    upcoming: z.enum(["true", "false"]).optional(),
  }), req.query);
  const ids = await visibleJobIds(ctx);
  const items = await db.applicationInterview.findMany({
    where: {
      organizationId: ctx.organizationId,
      ...(q.jobId ? { jobId: q.jobId } : ids ? { jobId: { in: ids } } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.upcoming === "true" ? { scheduledAt: { gte: new Date() } } : {}),
      ...(ctx.role === "interviewer"
        ? { OR: [{ participants: { some: { userId: ctx.userId } } }, ...(ids?.length ? [{ jobId: { in: ids } }] : [])] }
        : {}),
      ...(ctx.role === "viewer" ? { jobId: { in: ids ?? [] } } : {}),
    },
    include: interviewInclude, orderBy: { scheduledAt: "asc" }, take: 100,
  });
  res.json({ items: items.map(interviewDto) });
}));
router.get("/api/v1/organizations/:id/jobs/:jobId/interviews", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  await requireJobScope(ctx, String(req.params.jobId), "candidates.review");
  const items = await db.applicationInterview.findMany({
    where: { organizationId: ctx.organizationId, jobId: String(req.params.jobId) },
    include: interviewInclude, orderBy: { scheduledAt: "asc" }, take: 100,
  });
  res.json({ items: items.map(interviewDto) });
}));
router.get("/api/v1/organizations/:id/interviews/:interviewId", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const interview = await loadOrgInterview(ctx, String(req.params.interviewId));
  await assertInterviewScope(ctx, interview, "candidates.review");
  const [history, feedback] = await Promise.all([
    db.interviewHistory.findMany({ where: { interviewId: interview.id }, orderBy: { createdAt: "asc" } }),
    ctx.role === "viewer"
      ? Promise.resolve([])
      : db.interviewFeedback.findMany({
          where: {
            interviewId: interview.id,
            OR: [{ status: "submitted" }, { authorId: ctx.userId }],
          },
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        }),
  ]);
  res.json({ item: { ...interviewDto(interview), history, feedback } });
}));

router.patch("/api/v1/organizations/:id/interviews/:interviewId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "interviews.schedule");
  const body = parse(interviewBody.partial().omit({ participantIds: true }), req.body);
  const interview = await loadOrgInterview(ctx, String(req.params.interviewId));
  await assertInterviewScope(ctx, interview, "interviews.schedule");
  if (!["scheduled", "reschedule_requested"].includes(interview.status))
    throw new ConflictError("INTERVIEW_NOT_SCHEDULED", "Only scheduled interviews can be edited or rescheduled.");
  if (body.timezone) assertTimezone(body.timezone);
  const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : interview.scheduledAt;
  if (body.scheduledAt && scheduledAt <= new Date())
    throw new ValidationError("INTERVIEW_IN_PAST", "Interviews must be scheduled in the future (UTC).");
  const app = await db.jobApplication.findUniqueOrThrow({
    where: { id: interview.applicationId }, select: { candidateId: true, job: { select: { title: true } } },
  });
  const participantIds = interview.participants.map((p) => p.userId);
  const conflicts = await findConflicts(
    app.candidateId, participantIds, scheduledAt,
    body.durationMinutes ?? interview.durationMinutes, interview.id,
  );
  if (conflicts.length && !body.confirmConflict)
    throw new ConflictError("INTERVIEW_CONFLICT", "Candidate or a participant has an overlapping interview. Confirm to schedule anyway.");
  const rescheduled = Boolean(body.scheduledAt) && scheduledAt.getTime() !== interview.scheduledAt.getTime();
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.applicationInterview.update({
      where: { id: interview.id },
      data: {
        ...(body.title !== undefined ? { title: cleanText(body.title, 200) } : {}),
        ...(body.kind ? { kind: body.kind } : {}),
        scheduledAt,
        ...(body.timezone ? { timezone: body.timezone } : {}),
        ...(body.durationMinutes ? { durationMinutes: body.durationMinutes } : {}),
        ...(body.type ? { type: body.type } : {}),
        ...(body.location !== undefined ? { location: body.location ? cleanText(body.location, 300) : null } : {}),
        ...(body.meetingUrl !== undefined ? { meetingUrl: assertSafeUrl(body.meetingUrl, "meetingUrl") } : {}),
        ...(body.instructions !== undefined ? { instructions: body.instructions ? cleanText(body.instructions, 3000) : null } : {}),
        status: "scheduled", rescheduleRequestedAt: null, rescheduleReason: null,
        version: { increment: 1 },
      },
      include: interviewInclude,
    });
    await tx.interviewHistory.create({
      data: {
        organizationId: ctx.organizationId, interviewId: interview.id,
        action: rescheduled ? "rescheduled" : "updated", actorId: ctx.userId,
        detail: { scheduledAt: scheduledAt.toISOString() } as never,
      },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: rescheduled ? "interview.reschedule" : "interview.update", entityType: "interview", entityId: interview.id, metadata: { jobId: interview.jobId ?? undefined } });
    await notifyTx(tx, {
      userId: app.candidateId, type: rescheduled ? "interview_rescheduled" : "interview_updated",
      text: `Interview ${rescheduled ? "rescheduled" : "updated"} for ${app.job?.title ?? "a role"}.`,
      href: "/applications",
      dedupeKey: `interview:${interview.id}:v${row.version}:notify`,
    });
    return row;
  });
  res.json({ item: interviewDto(updated) });
}));

router.post("/api/v1/organizations/:id/interviews/:interviewId/action", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "interviews.schedule");
  const body = parse(z.object({
    action: z.enum(["cancel", "complete", "no_show"]),
    reason: z.string().max(1000).optional(),
  }), req.body);
  const interview = await loadOrgInterview(ctx, String(req.params.interviewId));
  await assertInterviewScope(ctx, interview, "interviews.schedule");
  if (!["scheduled", "reschedule_requested"].includes(interview.status))
    throw new ConflictError("INTERVIEW_NOT_SCHEDULED", "This interview is no longer scheduled.");
  const status = body.action === "cancel" ? "cancelled" : body.action === "complete" ? "completed" : "no_show";
  const app = await db.jobApplication.findUniqueOrThrow({
    where: { id: interview.applicationId }, select: { candidateId: true, job: { select: { title: true } } },
  });
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.applicationInterview.update({
      where: { id: interview.id },
      data: {
        status, version: { increment: 1 },
        ...(status === "cancelled" ? { cancelledAt: new Date() } : {}),
        ...(status === "completed" ? { completedAt: new Date() } : {}),
      },
      include: interviewInclude,
    });
    await tx.interviewHistory.create({
      data: { organizationId: ctx.organizationId, interviewId: interview.id, action: status, actorId: ctx.userId },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: `interview.${status}`, entityType: "interview", entityId: interview.id, metadata: { jobId: interview.jobId ?? undefined } });
    if (status === "cancelled")
      await notifyTx(tx, {
        userId: app.candidateId, type: "interview_cancelled",
        text: `Interview cancelled for ${app.job?.title ?? "a role"}.`,
        href: "/applications",
        dedupeKey: `interview:${interview.id}:cancelled:notify`,
      });
    return row;
  });
  res.json({ item: interviewDto(updated) });
}));

router.post("/api/v1/organizations/:id/interviews/:interviewId/participants", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "interviews.schedule");
  const body = parse(z.object({
    userId: z.string().min(1).max(200),
    role: z.enum(["interviewer", "observer"]).optional().default("interviewer"),
  }), req.body);
  const interview = await loadOrgInterview(ctx, String(req.params.interviewId));
  await assertInterviewScope(ctx, interview, "interviews.schedule");
  await validateParticipants(ctx, [body.userId]);
  const item = await db.$transaction(async (tx) => {
    const row = await tx.interviewParticipant.upsert({
      where: { interviewId_userId: { interviewId: interview.id, userId: body.userId } },
      update: { role: body.role, status: "invited" },
      create: { interviewId: interview.id, userId: body.userId, role: body.role },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "interview.participant_add", entityType: "interview", entityId: interview.id });
    if (body.userId !== ctx.userId)
      await notifyTx(tx, {
        userId: body.userId, type: "interview_participant",
        text: "You were added as an interview participant.",
        href: `/hire/applications/${interview.applicationId}`,
        dedupeKey: `interview:${interview.id}:participant:${body.userId}`,
      });
    return row;
  });
  res.status(201).json({ item });
}));
router.delete("/api/v1/organizations/:id/interviews/:interviewId/participants/:participantId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "interviews.schedule");
  const interview = await loadOrgInterview(ctx, String(req.params.interviewId));
  await assertInterviewScope(ctx, interview, "interviews.schedule");
  const deleted = await db.interviewParticipant.deleteMany({
    where: { id: String(req.params.participantId), interviewId: interview.id },
  });
  if (!deleted.count) throw new NotFoundError("PARTICIPANT_NOT_FOUND", "Participant not found.");
  await audit({ organizationId: ctx.organizationId, actorId: ctx.userId, action: "interview.participant_remove", entityType: "interview", entityId: interview.id });
  res.status(204).send();
}));

// ---------- Interview feedback (private draft, immutable submitted) ----------
const feedbackBody = z.object({
  rating: z.number().int().min(1).max(5).nullable().optional(),
  recommendation: z.enum(["strong_yes", "yes", "mixed", "no", "strong_no"]).nullable().optional(),
  strengths: z.string().max(5000).optional().default(""),
  concerns: z.string().max(5000).optional().default(""),
  notes: z.string().max(5000).optional().default(""),
});
async function assertFeedbackAuthor(ctx: OrgContext, interviewId: string) {
  const interview = await loadOrgInterview(ctx, interviewId);
  requirePermission(ctx, "evaluations.submit");
  const participant = interview.participants.find((p) => p.userId === ctx.userId);
  if (!participant && interview.createdById !== ctx.userId) {
    // Hiring-team members with evaluation permission may also give feedback.
    if (interview.jobId) await requireJobScope(ctx, interview.jobId, "evaluations.submit");
    else throw new ForbiddenError("FEEDBACK_SCOPE_LIMITED", "Only participants, the scheduler or hiring-team evaluators can give feedback.");
  }
  return interview;
}
router.get("/api/v1/organizations/:id/interviews/:interviewId/feedback", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const interview = await loadOrgInterview(ctx, String(req.params.interviewId));
  await assertInterviewScope(ctx, interview, "candidates.review");
  if (ctx.role === "viewer") { res.json({ items: [] }); return; }
  const items = await db.interviewFeedback.findMany({
    where: { interviewId: interview.id, OR: [{ status: "submitted" }, { authorId: ctx.userId }] },
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ items });
}));
router.post("/api/v1/organizations/:id/interviews/:interviewId/feedback", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(feedbackBody, req.body);
  const interview = await assertFeedbackAuthor(ctx, String(req.params.interviewId));
  const existing = await db.interviewFeedback.findUnique({
    where: { interviewId_authorId: { interviewId: interview.id, authorId: ctx.userId } },
  });
  if (existing?.status === "submitted")
    throw new ConflictError("FEEDBACK_IMMUTABLE", "Submitted feedback is immutable.");
  const data = {
    organizationId: ctx.organizationId, interviewId: interview.id,
    applicationId: interview.applicationId, authorId: ctx.userId,
    rating: body.rating ?? null, recommendation: body.recommendation ?? null,
    strengths: cleanText(body.strengths, 5000), concerns: cleanText(body.concerns, 5000),
    notes: cleanText(body.notes, 5000),
  };
  const item = existing
    ? await db.interviewFeedback.update({ where: { id: existing.id }, data })
    : await db.interviewFeedback.create({ data });
  res.status(existing ? 200 : 201).json({ item });
}));
router.patch("/api/v1/organizations/:id/interview-feedback/:feedbackId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(feedbackBody.partial(), req.body);
  const feedback = await db.interviewFeedback.findFirst({
    where: { id: String(req.params.feedbackId), organizationId: ctx.organizationId },
  });
  if (!feedback) throw new NotFoundError("FEEDBACK_NOT_FOUND", "Feedback not found.");
  if (feedback.authorId !== ctx.userId)
    throw new ForbiddenError("FEEDBACK_AUTHOR_ONLY", "Only the author can edit feedback.");
  if (feedback.status === "submitted")
    throw new ConflictError("FEEDBACK_IMMUTABLE", "Submitted feedback is immutable.");
  const item = await db.interviewFeedback.update({
    where: { id: feedback.id },
    data: {
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
      ...(body.recommendation !== undefined ? { recommendation: body.recommendation } : {}),
      ...(body.strengths !== undefined ? { strengths: cleanText(body.strengths, 5000) } : {}),
      ...(body.concerns !== undefined ? { concerns: cleanText(body.concerns, 5000) } : {}),
      ...(body.notes !== undefined ? { notes: cleanText(body.notes, 5000) } : {}),
    },
  });
  res.json({ item });
}));
router.post("/api/v1/organizations/:id/interview-feedback/:feedbackId/submit", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const feedback = await db.interviewFeedback.findFirst({
    where: { id: String(req.params.feedbackId), organizationId: ctx.organizationId },
    include: { interview: { select: { jobId: true, createdById: true } } },
  });
  if (!feedback) throw new NotFoundError("FEEDBACK_NOT_FOUND", "Feedback not found.");
  if (feedback.authorId !== ctx.userId)
    throw new ForbiddenError("FEEDBACK_AUTHOR_ONLY", "Only the author can submit feedback.");
  if (feedback.status === "submitted") { res.json({ item: feedback, idempotent: true }); return; }
  if (!feedback.recommendation && !feedback.rating)
    throw new ValidationError("FEEDBACK_INCOMPLETE", "A rating or recommendation is required to submit feedback.");
  const item = await db.$transaction(async (tx) => {
    const row = await tx.interviewFeedback.update({
      where: { id: feedback.id },
      data: { status: "submitted", submittedAt: new Date() },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "interview.feedback_submit", entityType: "interview", entityId: feedback.interviewId });
    if (feedback.interview.jobId)
      await notifyTeamTx(tx, {
        organizationId: ctx.organizationId, jobId: feedback.interview.jobId,
        type: "interview_feedback_submitted",
        text: "Interview feedback was submitted.",
        href: `/hire/applications/${feedback.applicationId}`,
        dedupeBase: `feedback:${feedback.id}:submitted`,
        excludeUserId: ctx.userId,
      });
    return row;
  });
  res.json({ item, idempotent: false });
}));
