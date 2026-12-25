import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { searchRateLimit, sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import { normalizeSkillName } from "../profiles/core.js";
import {
  EMPLOYMENT_TYPES, JOB_TRANSITIONS, SCREENING_TYPES,
  WORKPLACE_TYPES, assertSafeUrl, canTransitionJob, candidateSkillSignals,
  cleanText, computeMatch, isJobPubliclyEligible, jobInclude, jobPublicDto,
  matchForJob, orgMembership, pageMeta, pagination, slugify,
  type JobStatus,
} from "./core.js";
import {
  assertJobRelatedText, auditTx, ensurePipeline,
  requireJobScope, requireOrgContext, requireOrgWritable,
  requirePermission, visibleJobIds,
} from "../recruitment/core.js";
import { assertNotRestricted } from "../moderation/enforcement.js";

// B05 jobs: public catalogue/details, deterministic matching/recommendations,
// saved jobs + alerts, and minimum authorized job management/publication
// (full recruiter workspace is B06 on these same models).

export const router = Router();

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success)
    throw new ValidationError("VALIDATION_ERROR", "Validation failed.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  return r.data;
}

const skillInput = z.array(z.string().min(1).max(80)).max(30).optional();
const jobBody = z.object({
  title: z.string().min(3).max(200),
  category: z.string().max(80).optional().default("Engineering"),
  department: z.string().max(80).optional().default(""),
  description: z.string().max(20000).optional().default(""),
  responsibilities: z.array(z.string().max(1000)).max(30).optional().default([]),
  requirements: z.array(z.string().max(1000)).max(30).optional().default([]),
  benefits: z.array(z.string().max(500)).max(30).optional().default([]),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional().default("full-time"),
  workplaceType: z.enum(WORKPLACE_TYPES).optional().default("hybrid"),
  location: z.string().max(200).optional().default(""),
  experienceMinYears: z.number().int().min(0).max(50).optional().default(0),
  experienceMaxYears: z.number().int().min(0).max(50).nullable().optional(),
  salaryMin: z.number().int().min(0).nullable().optional(),
  salaryMax: z.number().int().min(0).nullable().optional(),
  currency: z.string().length(3).optional().default("INR"),
  salaryPeriod: z.enum(["year", "month", "hour"]).optional().default("year"),
  salaryVisible: z.boolean().optional().default(true),
  applicationMethod: z.enum(["native", "external"]).optional().default("native"),
  externalUrl: z.string().max(1000).nullable().optional(),
  positions: z.number().int().min(1).max(1000).optional().default(1),
  deadlineAt: z.string().datetime().nullable().optional(),
  requiredSkills: skillInput,
  preferredSkills: skillInput,
});
const jobPatch = jobBody.partial().extend({ version: z.number().int().min(1).optional() });

function validateJobNumbers(b: { salaryMin?: number | null; salaryMax?: number | null; experienceMinYears?: number; experienceMaxYears?: number | null }) {
  if (b.salaryMin != null && b.salaryMax != null && b.salaryMin > b.salaryMax)
    throw new ValidationError("INVALID_SALARY", "salaryMin must not exceed salaryMax.");
  if (b.experienceMaxYears != null && b.experienceMinYears != null && b.experienceMaxYears < b.experienceMinYears)
    throw new ValidationError("INVALID_EXPERIENCE", "experienceMaxYears must be >= experienceMinYears.");
}

async function upsertJobSkills(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], jobId: string, required?: string[], preferred?: string[]) {
  if (required === undefined && preferred === undefined) return;
  await tx.jobSkill.deleteMany({ where: { jobId } });
  const rows: { jobId: string; skillId: string; name: string; normalizedName: string; kind: string; position: number }[] = [];
  const seen = new Set<string>();
  const add = async (names: string[] | undefined, kind: string) => {
    for (const [i, raw] of (names ?? []).entries()) {
      const name = cleanText(raw, 80);
      const normalizedName = normalizeSkillName(name);
      if (!name || seen.has(`${kind}:${normalizedName}`)) continue;
      seen.add(`${kind}:${normalizedName}`);
      const skillId = slugify(name);
      await tx.skill.upsert({
        where: { id: skillId },
        update: { slug: skillId, name },
        create: { id: skillId, slug: skillId, name },
      });
      rows.push({ jobId, skillId, name, normalizedName, kind, position: i });
    }
  };
  await add(required, "required");
  await add(preferred, "preferred");
  if (rows.length) await tx.jobSkill.createMany({ data: rows });
}

// ---------- Minimum authorized job management (B06 expands) ----------
router.post("/api/v1/organizations/:id/jobs", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requirePermission(ctx, "jobs.create"); requireOrgWritable(ctx);
  await assertNotRestricted(req.user!.id, "RESTRICT_JOB_POSTING", "Job posting is restricted on your account by moderation.");
  const body = parse(jobBody, req.body);
  validateJobNumbers(body);
  const externalUrl = assertSafeUrl(body.externalUrl, "externalUrl");
  if (body.applicationMethod === "external" && !externalUrl)
    throw new ValidationError("EXTERNAL_URL_REQUIRED", "External jobs need an externalUrl.");
  const org = await db.organization.findUniqueOrThrow({ where: { id: String(req.params.id) } });
  const base = slugify(`${body.title}-${org.slug}`);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const job = await db.$transaction(async (tx) => {
        const created = await tx.job.create({
          data: {
            slug: attempt === 0 ? base : `${base}-${attempt + 1}`,
            organizationId: org.id, title: cleanText(body.title, 200),
            category: cleanText(body.category, 80), department: cleanText(body.department, 80), description: cleanText(body.description, 20000),
            responsibilities: body.responsibilities.map((s) => cleanText(s, 1000)),
            requirements: body.requirements.map((s) => cleanText(s, 1000)),
            benefits: body.benefits.map((s) => cleanText(s, 500)),
            employmentType: body.employmentType, workplaceType: body.workplaceType,
            location: cleanText(body.location, 200),
            experienceMinYears: body.experienceMinYears, experienceMaxYears: body.experienceMaxYears ?? null,
            salaryMin: body.salaryMin ?? null, salaryMax: body.salaryMax ?? null,
            currency: body.currency.toUpperCase(), salaryPeriod: body.salaryPeriod,
            salaryVisible: body.salaryVisible, applicationMethod: body.applicationMethod,
            externalUrl, positions: body.positions,
            deadlineAt: body.deadlineAt ? new Date(body.deadlineAt) : null,
            createdById: req.user!.id, isDemo: org.isDemo,
          },
        });
        await upsertJobSkills(tx, created.id, body.requiredSkills ?? [], body.preferredSkills ?? []);
        await tx.jobStatusHistory.create({
          data: { jobId: created.id, fromStatus: null, toStatus: "DRAFT", actorId: req.user!.id },
        });
        const full = await tx.job.findUniqueOrThrow({ where: { id: created.id }, include: jobInclude });
        await tx.jobRevision.create({
          data: { jobId: created.id, organizationId: org.id, version: full.version, changeSummary: "Job created (draft)", snapshot: jobPublicDto(full) as never, actorId: req.user!.id },
        });
        await auditTx(tx, { organizationId: org.id, actorId: req.user!.id, action: "job.create", entityType: "job", entityId: created.id });
        return full;
      });
      await ensurePipeline(org.id, job.id);
      res.status(201).json({ item: { ...jobPublicDto(job), version: job.version, department: job.department } });
      return;
    } catch (err) {
      if (!isUniqueViolation(err) || attempt === 4) throw err;
    }
  }
}));

router.get("/api/v1/organizations/:id/jobs", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const { page, limit, skip } = pagination(req.query as Record<string, unknown>);
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 100) : "";
  const department = typeof req.query.department === "string" ? req.query.department : undefined;
  const scopedIds = await visibleJobIds(ctx);
  const where: Record<string, unknown> = {
    organizationId: ctx.organizationId,
    ...(status ? { status } : {}),
    ...(department ? { department } : {}),
    ...(scopedIds ? { id: { in: scopedIds } } : {}),
    ...(q ? { OR: [
      { title: { contains: q, mode: "insensitive" } },
      { department: { contains: q, mode: "insensitive" } },
      { location: { contains: q, mode: "insensitive" } },
    ] } : {}),
  };
  const [total, jobs] = await Promise.all([
    db.job.count({ where: where as never }),
    db.job.findMany({ where: where as never, include: jobInclude, orderBy: { updatedAt: "desc" }, skip, take: limit }),
  ]);
  const counts = jobs.length
    ? await db.jobApplication.groupBy({
        by: ["jobId", "status"],
        where: { jobId: { in: jobs.map((j) => j.id) }, status: { not: "DRAFT" } },
        _count: { _all: true },
      })
    : [];
  const countFor = (jobId: string, statuses?: string[]) => counts
    .filter((c) => c.jobId === jobId && (!statuses || statuses.includes(c.status)))
    .reduce((a, c) => a + c._count._all, 0);
  res.json({
    items: jobs.map((j) => ({
      ...jobPublicDto(j), version: j.version, department: j.department,
      applicationCount: countFor(j.id),
      awaitingReview: countFor(j.id, ["SUBMITTED", "UNDER_REVIEW"]),
      hiredCount: countFor(j.id, ["HIRED"]),
    })),
    meta: pageMeta(total, page, limit),
  });
}));

async function manageableJob(jobId: string, userId: string, permission: "jobs.edit" | "jobs.publish" | "jobs.create" = "jobs.edit") {
  const job = await db.job.findUnique({ where: { id: jobId }, include: jobInclude });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const ctx = await requireOrgContext(job.organizationId, userId);
  requirePermission(ctx, permission);
  requireOrgWritable(ctx);
  return job;
}

router.patch("/api/v1/jobs/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await manageableJob(String(req.params.id), req.user!.id);
  if (job.status === "ARCHIVED") throw new ConflictError("JOB_ARCHIVED", "Archived jobs cannot be edited.");
  const body = parse(jobPatch, req.body);
  validateJobNumbers({
    salaryMin: body.salaryMin !== undefined ? body.salaryMin : job.salaryMin,
    salaryMax: body.salaryMax !== undefined ? body.salaryMax : job.salaryMax,
    experienceMinYears: body.experienceMinYears ?? job.experienceMinYears,
    experienceMaxYears: body.experienceMaxYears !== undefined ? body.experienceMaxYears : job.experienceMaxYears,
  });
  const updated = await db.$transaction(async (tx) => {
    const data: Record<string, unknown> = { version: { increment: 1 } };
    const textFields = ["title", "category", "department", "description", "location"] as const;
    for (const f of textFields) if (body[f] !== undefined) data[f] = cleanText(body[f], f === "description" ? 20000 : 200);
    for (const f of ["responsibilities", "requirements", "benefits"] as const)
      if (body[f] !== undefined) data[f] = body[f]!.map((s) => cleanText(s, 1000));
    for (const f of ["employmentType", "workplaceType", "experienceMinYears", "experienceMaxYears", "salaryMin", "salaryMax", "salaryPeriod", "salaryVisible", "applicationMethod", "positions"] as const)
      if (body[f] !== undefined) data[f] = body[f];
    if (body.currency !== undefined) data.currency = body.currency.toUpperCase();
    if (body.externalUrl !== undefined) data.externalUrl = assertSafeUrl(body.externalUrl, "externalUrl");
    if (body.deadlineAt !== undefined) data.deadlineAt = body.deadlineAt ? new Date(body.deadlineAt) : null;
    const count = await tx.job.updateMany({
      where: { id: job.id, ...(body.version ? { version: body.version } : {}) }, data,
    });
    if (!count.count) throw new ConflictError("VERSION_CONFLICT", "Job changed; reload and retry.");
    if (body.requiredSkills !== undefined || body.preferredSkills !== undefined) {
      const current = await tx.jobSkill.findMany({ where: { jobId: job.id } });
      await upsertJobSkills(tx, job.id,
        body.requiredSkills ?? current.filter((s) => s.kind === "required").map((s) => s.name),
        body.preferredSkills ?? current.filter((s) => s.kind === "preferred").map((s) => s.name));
    }
    const full = await tx.job.findUniqueOrThrow({ where: { id: job.id }, include: jobInclude });
    await tx.jobRevision.upsert({
      where: { jobId_version: { jobId: job.id, version: full.version } },
      update: {}, create: { jobId: job.id, organizationId: job.organizationId, version: full.version, changeSummary: "Job edited", snapshot: jobPublicDto(full) as never, actorId: req.user!.id },
    });
    await auditTx(tx, { organizationId: job.organizationId, actorId: req.user!.id, action: "job.update", entityType: "job", entityId: job.id, metadata: { version: full.version } });
    return full;
  });
  res.json({ item: { ...jobPublicDto(updated), version: updated.version, department: updated.department } });
}));

router.post("/api/v1/jobs/:id/publication", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await manageableJob(String(req.params.id), req.user!.id, "jobs.publish");
  const body = parse(z.object({
    action: z.enum(["publish", "pause", "resume", "close", "archive", "reopen"]),
    note: z.string().max(1000).optional(),
  }), req.body);
  const to = JOB_TRANSITIONS[body.action][0];
  if (job.status === to) {
    res.json({ item: { ...jobPublicDto(job), version: job.version }, idempotent: true });
    return;
  }
  if (!canTransitionJob(job.status, to))
    throw new ConflictError("INVALID_JOB_TRANSITION", `Cannot ${body.action} a ${job.status} job.`);
  if (to === "PUBLISHED") {
    await assertNotRestricted(req.user!.id, "RESTRICT_JOB_POSTING", "Job posting is restricted on your account by moderation.");
    if (!job.title || !job.description)
      throw new ValidationError("JOB_INCOMPLETE", "Title and description are required to publish.");
    if (job.deadlineAt && job.deadlineAt <= new Date())
      throw new ValidationError("JOB_DEADLINE_PAST", "Deadline is in the past; extend it before publishing.");
    if (job.applicationMethod === "external" && !job.externalUrl)
      throw new ValidationError("EXTERNAL_URL_REQUIRED", "External jobs need an externalUrl.");
  }
  const updated = await db.$transaction(async (tx) => {
    const count = await tx.job.updateMany({
      where: { id: job.id, status: job.status, version: job.version },
      data: {
        status: to, version: { increment: 1 },
        ...(to === "PUBLISHED" ? { publishedAt: job.publishedAt ?? new Date(), closedAt: null } : {}),
        ...(to === "CLOSED" || to === "ARCHIVED" ? { closedAt: new Date() } : {}),
      },
    });
    if (!count.count) throw new ConflictError("VERSION_CONFLICT", "Job changed; reload and retry.");
    await tx.jobStatusHistory.create({
      data: { jobId: job.id, fromStatus: job.status, toStatus: to, actorId: req.user!.id, note: body.note ? cleanText(body.note, 1000) : null },
    });
    await auditTx(tx, { organizationId: job.organizationId, actorId: req.user!.id, action: `job.${body.action}`, entityType: "job", entityId: job.id, metadata: { fromStatus: job.status, toStatus: to } });
    return tx.job.findUniqueOrThrow({ where: { id: job.id }, include: jobInclude });
  });
  res.json({ item: { ...jobPublicDto(updated), version: updated.version } });
}));

// Screening questions: DRAFT-only authoring (no retroactive changes).
const questionBody = z.object({
  prompt: z.string().min(3).max(1000),
  type: z.enum(SCREENING_TYPES),
  required: z.boolean().optional().default(true),
  options: z.array(z.string().min(1).max(200)).max(20).optional(),
  minValue: z.number().nullable().optional(),
  maxValue: z.number().nullable().optional(),
  maxLength: z.number().int().min(1).max(10000).nullable().optional(),
  position: z.number().int().min(0).max(100).optional(),
});
function validateQuestion(q: z.infer<typeof questionBody>) {
  assertJobRelatedText(q.prompt, "Screening question");
  if ((q.type === "single_choice" || q.type === "multi_choice") && (!q.options || q.options.length < 2))
    throw new ValidationError("SCREENING_OPTIONS_REQUIRED", "Choice questions need at least two options.");
  if (q.minValue != null && q.maxValue != null && q.minValue > q.maxValue)
    throw new ValidationError("SCREENING_RANGE", "minValue must not exceed maxValue.");
}
router.get("/api/v1/jobs/:id/screening-questions", optionalAuth, asyncHandler(async (req, res) => {
  const job = await db.job.findUnique({ where: { id: String(req.params.id) }, select: { id: true, status: true, deadlineAt: true, organizationId: true } });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const member = req.user ? await orgMembership(job.organizationId, req.user.id) : null;
  if (!isJobPubliclyEligible(job) && !member)
    throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const items = await db.jobScreeningQuestion.findMany({
    where: { jobId: job.id }, orderBy: { position: "asc" },
  });
  res.json({ items });
}));
router.post("/api/v1/jobs/:id/screening-questions", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await manageableJob(String(req.params.id), req.user!.id);
  if (job.status !== "DRAFT")
    throw new ConflictError("SCREENING_LOCKED", "Screening questions can only change while the job is a draft.");
  const body = parse(questionBody, req.body);
  validateQuestion(body);
  const count = await db.jobScreeningQuestion.count({ where: { jobId: job.id } });
  if (count >= 20) throw new ValidationError("SCREENING_LIMIT", "At most 20 screening questions.");
  try {
    const item = await db.jobScreeningQuestion.create({
      data: {
        jobId: job.id, prompt: cleanText(body.prompt, 1000), type: body.type,
        required: body.required, options: body.options ?? undefined,
        minValue: body.minValue ?? null, maxValue: body.maxValue ?? null,
        maxLength: body.maxLength ?? null, position: body.position ?? count,
      },
    });
    res.status(201).json({ item });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("SCREENING_POSITION_TAKEN", "Question position is taken.");
    throw err;
  }
}));
router.delete("/api/v1/jobs/:id/screening-questions/:questionId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await manageableJob(String(req.params.id), req.user!.id);
  if (job.status !== "DRAFT")
    throw new ConflictError("SCREENING_LOCKED", "Screening questions can only change while the job is a draft.");
  const deleted = await db.jobScreeningQuestion.deleteMany({
    where: { id: String(req.params.questionId), jobId: job.id },
  });
  if (!deleted.count) throw new NotFoundError("QUESTION_NOT_FOUND", "Question not found.");
  res.status(204).send();
}));


// B06: screening question edit/reorder (draft-only, versioned), duplicate,
// member preview, revision history.
router.patch("/api/v1/jobs/:id/screening-questions/:questionId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await manageableJob(String(req.params.id), req.user!.id);
  if (job.status !== "DRAFT")
    throw new ConflictError("SCREENING_LOCKED", "Screening questions can only change while the job is a draft; submitted answers keep their snapshot.");
  const body = parse(questionBody.partial(), req.body);
  if (body.prompt) assertJobRelatedText(body.prompt, "Screening question");
  const existing = await db.jobScreeningQuestion.findFirst({
    where: { id: String(req.params.questionId), jobId: job.id },
  });
  if (!existing) throw new NotFoundError("QUESTION_NOT_FOUND", "Question not found.");
  const merged = {
    prompt: body.prompt ?? existing.prompt, type: body.type ?? existing.type,
    required: body.required ?? existing.required,
    options: body.options ?? (existing.options as string[] | null) ?? undefined,
    minValue: body.minValue !== undefined ? body.minValue : existing.minValue,
    maxValue: body.maxValue !== undefined ? body.maxValue : existing.maxValue,
    maxLength: body.maxLength !== undefined ? body.maxLength : existing.maxLength,
    position: existing.position,
  };
  validateQuestion(merged as never);
  const item = await db.jobScreeningQuestion.update({
    where: { id: existing.id },
    data: {
      prompt: cleanText(merged.prompt, 1000), type: merged.type,
      required: merged.required, options: merged.options ?? undefined,
      minValue: merged.minValue, maxValue: merged.maxValue,
      maxLength: merged.maxLength, version: { increment: 1 },
    },
  });
  res.json({ item });
}));

router.put("/api/v1/jobs/:id/screening-questions/order", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await manageableJob(String(req.params.id), req.user!.id);
  if (job.status !== "DRAFT")
    throw new ConflictError("SCREENING_LOCKED", "Screening questions can only change while the job is a draft.");
  const body = parse(z.object({ questionIds: z.array(z.string().min(1).max(200)).max(20) }), req.body);
  const existing = await db.jobScreeningQuestion.findMany({ where: { jobId: job.id }, select: { id: true } });
  if (existing.length !== body.questionIds.length || existing.some((q) => !body.questionIds.includes(q.id)))
    throw new ValidationError("SCREENING_ORDER_INVALID", "Order must list every question exactly once.");
  await db.$transaction(async (tx) => {
    // Two-phase positions avoid the (jobId, position) unique collision.
    for (const [i, id] of body.questionIds.entries())
      await tx.jobScreeningQuestion.update({ where: { id }, data: { position: 1000 + i } });
    for (const [i, id] of body.questionIds.entries())
      await tx.jobScreeningQuestion.update({ where: { id }, data: { position: i, version: { increment: 1 } } });
  });
  const items = await db.jobScreeningQuestion.findMany({ where: { jobId: job.id }, orderBy: { position: "asc" } });
  res.json({ items });
}));

router.post("/api/v1/jobs/:id/duplicate", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const source = await manageableJob(String(req.params.id), req.user!.id, "jobs.create");
  const body = parse(z.object({
    title: z.string().min(3).max(200).optional(),
    copyHiringTeam: z.boolean().optional().default(true),
  }), req.body ?? {});
  const org = await db.organization.findUniqueOrThrow({ where: { id: source.organizationId } });
  const title = body.title ? cleanText(body.title, 200) : `${source.title} (Copy)`;
  const base = slugify(`${title}-${org.slug}`);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const job = await db.$transaction(async (tx) => {
        const created = await tx.job.create({
          data: {
            slug: attempt === 0 ? base : `${base}-${attempt + 1}`,
            organizationId: org.id, title, category: source.category,
            department: source.department, description: source.description,
            responsibilities: source.responsibilities, requirements: source.requirements,
            benefits: source.benefits, employmentType: source.employmentType,
            workplaceType: source.workplaceType, location: source.location,
            experienceMinYears: source.experienceMinYears,
            experienceMaxYears: source.experienceMaxYears,
            salaryMin: source.salaryMin, salaryMax: source.salaryMax,
            currency: source.currency, salaryPeriod: source.salaryPeriod,
            salaryVisible: source.salaryVisible,
            applicationMethod: source.applicationMethod,
            externalUrl: source.externalUrl, positions: source.positions,
            // Duplicates start as drafts with no deadline and NO candidates:
            // applications, evaluations and offers are never copied.
            status: "DRAFT", deadlineAt: null,
            createdById: req.user!.id, isDemo: org.isDemo,
          },
        });
        const skills = await tx.jobSkill.findMany({ where: { jobId: source.id } });
        if (skills.length)
          await tx.jobSkill.createMany({
            data: skills.map((sk) => ({
              jobId: created.id, skillId: sk.skillId, name: sk.name,
              normalizedName: sk.normalizedName, kind: sk.kind, position: sk.position,
            })),
          });
        const questions = await tx.jobScreeningQuestion.findMany({
          where: { jobId: source.id }, orderBy: { position: "asc" },
        });
        if (questions.length)
          await tx.jobScreeningQuestion.createMany({
            data: questions.map((q) => ({
              jobId: created.id, prompt: q.prompt, type: q.type,
              required: q.required, options: q.options ?? undefined,
              minValue: q.minValue, maxValue: q.maxValue,
              maxLength: q.maxLength, position: q.position,
            })),
          });
        if (body.copyHiringTeam) {
          const team = await tx.hiringTeamMember.findMany({
            where: { jobId: source.id, status: "active" },
          });
          if (team.length)
            await tx.hiringTeamMember.createMany({
              data: team.map((t) => ({
                organizationId: org.id, jobId: created.id, userId: t.userId,
                teamRole: t.teamRole, canViewDocuments: t.canViewDocuments,
                addedById: req.user!.id,
              })),
              skipDuplicates: true,
            });
        }
        await tx.jobStatusHistory.create({
          data: { jobId: created.id, fromStatus: null, toStatus: "DRAFT", actorId: req.user!.id, note: `Duplicated from ${source.id}` },
        });
        const full = await tx.job.findUniqueOrThrow({ where: { id: created.id }, include: jobInclude });
        await tx.jobRevision.create({
          data: { jobId: created.id, organizationId: org.id, version: full.version, changeSummary: "Duplicated job (draft, no candidates copied)", snapshot: jobPublicDto(full) as never, actorId: req.user!.id },
        });
        await auditTx(tx, { organizationId: org.id, actorId: req.user!.id, action: "job.duplicate", entityType: "job", entityId: created.id, metadata: { sourceJobId: source.id } });
        return full;
      });
      await ensurePipeline(org.id, job.id);
      res.status(201).json({ item: { ...jobPublicDto(job), version: job.version, department: job.department } });
      return;
    } catch (err) {
      if (!isUniqueViolation(err) || attempt === 4) throw err;
    }
  }
}));

router.get("/api/v1/jobs/:id/preview", requireAuth, asyncHandler(async (req, res) => {
  const job = await db.job.findUnique({ where: { id: String(req.params.id) }, include: jobInclude });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const ctx = await requireOrgContext(job.organizationId, req.user!.id);
  await requireJobScope(ctx, job.id, "candidates.review").catch(async (err) => {
    // Job editors who are not candidate reviewers still preview their job.
    if (["owner", "admin", "recruiter"].includes(ctx.role)) return;
    throw err;
  });
  const [questions, teamCount, applicationCount] = await Promise.all([
    db.jobScreeningQuestion.findMany({ where: { jobId: job.id }, orderBy: { position: "asc" } }),
    db.hiringTeamMember.count({ where: { jobId: job.id, status: "active" } }),
    db.jobApplication.count({ where: { jobId: job.id, status: { not: "DRAFT" } } }),
  ]);
  res.json({
    item: {
      ...jobPublicDto(job), version: job.version, department: job.department,
      screeningQuestions: questions, hiringTeamCount: teamCount, applicationCount,
      previewNote: "Member preview. Candidates see this job on the public board only while it is published and unexpired.",
    },
  });
}));

router.get("/api/v1/jobs/:id/revisions", requireAuth, asyncHandler(async (req, res) => {
  const job = await manageableJob(String(req.params.id), req.user!.id);
  const items = await db.jobRevision.findMany({
    where: { jobId: job.id }, orderBy: { version: "desc" }, take: 50,
    select: { id: true, version: true, changeSummary: true, actorId: true, createdAt: true, snapshot: true },
  });
  res.json({ items });
}));

// ---------- Public catalogue ----------
const catalogueQuery = z.object({
  q: z.string().max(100).optional().default(""),
  category: z.string().max(80).optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  workplaceType: z.enum(WORKPLACE_TYPES).optional(),
  location: z.string().max(120).optional(),
  skill: z.string().max(80).optional(),
  experienceMax: z.coerce.number().int().min(0).max(50).optional(),
  salaryMin: z.coerce.number().int().min(0).optional(),
  sort: z.enum(["newest", "deadline", "salary_desc", "salary_asc", "title"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});
function eligibleWhere(now = new Date()) {
  return {
    status: "PUBLISHED",
    organization: { status: "active" },
    OR: [{ deadlineAt: null }, { deadlineAt: { gt: now } }],
  };
}

router.get("/api/v1/jobs", optionalAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const params = parse(catalogueQuery, req.query);
  const where: Record<string, unknown> = { ...eligibleWhere() };
  if (params.category) where.category = { equals: params.category, mode: "insensitive" };
  if (params.employmentType) where.employmentType = params.employmentType;
  if (params.workplaceType) where.workplaceType = params.workplaceType;
  if (params.location) where.location = { contains: params.location, mode: "insensitive" };
  if (params.experienceMax !== undefined) where.experienceMinYears = { lte: params.experienceMax };
  if (params.salaryMin !== undefined) where.salaryMax = { gte: params.salaryMin };
  if (params.skill) where.skills = { some: { normalizedName: normalizeSkillName(params.skill) } };
  if (params.q) {
    where.AND = [{
      OR: [
        { title: { contains: params.q, mode: "insensitive" } },
        { description: { contains: params.q, mode: "insensitive" } },
        { category: { contains: params.q, mode: "insensitive" } },
        { location: { contains: params.q, mode: "insensitive" } },
        { organization: { name: { contains: params.q, mode: "insensitive" } } },
        { skills: { some: { name: { contains: params.q, mode: "insensitive" } } } },
      ],
    }];
  }
  const orderBy =
    params.sort === "deadline" ? [{ deadlineAt: "asc" as const }, { publishedAt: "desc" as const }]
    : params.sort === "salary_desc" ? [{ salaryMax: "desc" as const }, { publishedAt: "desc" as const }]
    : params.sort === "salary_asc" ? [{ salaryMin: "asc" as const }, { publishedAt: "desc" as const }]
    : params.sort === "title" ? [{ title: "asc" as const }]
    : [{ publishedAt: "desc" as const }, { createdAt: "desc" as const }];
  const [total, jobs, savedIds] = await Promise.all([
    db.job.count({ where: where as never }),
    db.job.findMany({ where: where as never, include: jobInclude, orderBy, skip: (params.page - 1) * params.limit, take: params.limit }),
    req.user
      ? db.savedJob.findMany({ where: { userId: req.user.id }, select: { jobId: true } }).then((r) => new Set(r.map((x) => x.jobId)))
      : Promise.resolve(new Set<string>()),
  ]);
  res.json({
    items: jobs.map((j) => jobPublicDto(j, { saved: savedIds.has(j.id) })),
    meta: pageMeta(total, params.page, params.limit),
  });
}));

router.get("/api/v1/jobs/categories", optionalAuth, asyncHandler(async (_req, res) => {
  const rows = await db.job.groupBy({
    by: ["category"], where: eligibleWhere() as never, _count: { _all: true },
    orderBy: { category: "asc" },
  });
  res.json({ items: rows.map((r) => ({ category: r.category, count: r._count._all })) });
}));

router.get("/api/v1/jobs/filters", optionalAuth, asyncHandler(async (_req, res) => {
  const where = eligibleWhere() as never;
  const [categories, employment, workplace, locations, skills] = await Promise.all([
    db.job.groupBy({ by: ["category"], where, _count: { _all: true } }),
    db.job.groupBy({ by: ["employmentType"], where, _count: { _all: true } }),
    db.job.groupBy({ by: ["workplaceType"], where, _count: { _all: true } }),
    db.job.groupBy({ by: ["location"], where, _count: { _all: true }, orderBy: { location: "asc" }, take: 50 }),
    db.jobSkill.groupBy({ by: ["name"], where: { job: eligibleWhere() as never }, _count: { _all: true }, orderBy: { name: "asc" }, take: 100 }),
  ]);
  const facet = (rows: { _count: { _all: number } }[], key: string) =>
    rows.map((r) => ({ value: (r as unknown as Record<string, string>)[key], count: r._count._all }));
  res.json({
    categories: facet(categories, "category"),
    employmentTypes: facet(employment, "employmentType"),
    workplaceTypes: facet(workplace, "workplaceType"),
    locations: facet(locations.filter((l) => l.location), "location"),
    skills: facet(skills, "name"),
  });
}));

// Deterministic recommendations: match coverage + recency, with reasons.
// No protected attributes, no opaque model, no auto-apply.
router.get("/api/v1/jobs/recommended", requireAuth, asyncHandler(async (req, res) => {
  const { limit } = pagination(req.query as Record<string, unknown>);
  const [jobs, signals, applied] = await Promise.all([
    db.job.findMany({ where: eligibleWhere() as never, include: jobInclude, orderBy: { publishedAt: "desc" }, take: 200 }),
    candidateSkillSignals(req.user!.id),
    db.jobApplication.findMany({
      where: { candidateId: req.user!.id, source: "native", status: { not: "WITHDRAWN" } },
      select: { jobId: true },
    }),
  ]);
  const appliedIds = new Set(applied.map((a) => a.jobId));
  const hasSignals = signals.claimed.size > 0 || signals.verification.size > 0;
  const scored = jobs
    .filter((j) => !appliedIds.has(j.id))
    .map((job) => {
      const match = computeMatch(job.skills, signals.claimed, signals.verification);
      const reasons: string[] = [];
      if (!hasSignals) reasons.push("New here — add portfolio skills for personalised recommendations. Showing recent eligible jobs.");
      const verified = [...match.required.skills, ...match.preferred.skills].filter((s) => s.representation === "verified");
      const learning = [...match.required.skills, ...match.preferred.skills].filter((s) => s.representation === "learning-backed");
      if (verified.length) reasons.push(`Verified evidence for ${verified.map((s) => s.name).join(", ")}.`);
      if (learning.length) reasons.push(`Learning-backed ${learning.map((s) => s.name).join(", ")}.`);
      if (match.coveragePercent !== null && hasSignals)
        reasons.push(`${match.coveragePercent}% represented-skill coverage (see match breakdown).`);
      if (!reasons.length) reasons.push("Recent eligible opening.");
      return { job, match, reasons };
    })
    .sort((a, b) =>
      (b.match.coveragePercent ?? -1) - (a.match.coveragePercent ?? -1) ||
      (b.job.publishedAt?.getTime() ?? 0) - (a.job.publishedAt?.getTime() ?? 0) ||
      a.job.title.localeCompare(b.job.title))
    .slice(0, limit);
  res.json({
    items: scored.map(({ job, match, reasons }) =>
      jobPublicDto(job, { matchCoveragePercent: match.coveragePercent, recommendationReasons: reasons })),
    personalized: hasSignals,
  });
}));

router.get("/api/v1/jobs/:id/related", optionalAuth, asyncHandler(async (req, res) => {
  const job = await db.job.findUnique({
    where: { id: String(req.params.id) },
    select: { id: true, category: true, skills: { select: { normalizedName: true } } },
  });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const names = job.skills.map((s) => s.normalizedName);
  const related = await db.job.findMany({
    where: {
      ...eligibleWhere(), id: { not: job.id },
      OR: [{ category: job.category }, ...(names.length ? [{ skills: { some: { normalizedName: { in: names } } } }] : [])],
    } as never,
    include: jobInclude, orderBy: { publishedAt: "desc" }, take: 6,
  });
  res.json({ items: related.map((j) => jobPublicDto(j)) });
}));

router.get("/api/v1/jobs/:id/match", requireAuth, asyncHandler(async (req, res) => {
  const job = await db.job.findUnique({ where: { id: String(req.params.id) }, select: { status: true, deadlineAt: true, organizationId: true } });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const member = await orgMembership(job.organizationId, req.user!.id);
  if (!isJobPubliclyEligible(job) && !member) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  res.json({ item: await matchForJob(req.user!.id, String(req.params.id)) });
}));

router.get("/api/v1/jobs/:id/skill-gaps", requireAuth, asyncHandler(async (req, res) => {
  const match = await matchForJob(req.user!.id, String(req.params.id));
  res.json({ items: match.gaps, coveragePercent: match.coveragePercent, disclaimer: match.disclaimer });
}));

router.get("/api/v1/jobs/:id", optionalAuth, asyncHandler(async (req, res) => {
  const job = await db.job.findUnique({ where: { id: String(req.params.id) }, include: jobInclude });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const member = req.user ? await orgMembership(job.organizationId, req.user.id) : null;
  const ownApplication = req.user
    ? await db.jobApplication.findFirst({
        where: { candidateId: req.user.id, jobId: job.id, source: "native", status: { not: "WITHDRAWN" } },
        select: { id: true, status: true },
      })
    : null;
  // Draft/archived are private to the organization. Paused/closed/expired
  // stay readable (existing applicants + honest closed state) but are
  // excluded from catalogue/search and accept no applications.
  if ((job.status === "DRAFT" || job.status === "ARCHIVED") && !member)
    throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const saved = req.user
    ? Boolean(await db.savedJob.findUnique({ where: { userId_jobId: { userId: req.user.id, jobId: job.id } } }))
    : false;
  const questions = await db.jobScreeningQuestion.findMany({
    where: { jobId: job.id }, orderBy: { position: "asc" },
    select: { id: true, prompt: true, type: true, required: true, options: true, minValue: true, maxValue: true, maxLength: true, position: true },
  });
  res.json({
    item: jobPublicDto(job, {
      saved,
      screeningQuestions: questions,
      myApplication: ownApplication,
      ...(member ? { version: job.version, organizationRole: member.role } : {}),
    }),
  });
}));

// ---------- Saved jobs (idempotent) ----------
router.get("/api/v1/me/saved-jobs", requireAuth, asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query as Record<string, unknown>);
  const [total, rows] = await Promise.all([
    db.savedJob.count({ where: { userId: req.user!.id } }),
    db.savedJob.findMany({
      where: { userId: req.user!.id }, include: { job: { include: jobInclude } },
      orderBy: { createdAt: "desc" }, skip, take: limit,
    }),
  ]);
  res.json({
    items: rows.map((r) => jobPublicDto(r.job, { saved: true, savedAt: r.createdAt })),
    meta: pageMeta(total, page, limit),
  });
}));
router.put("/api/v1/me/saved-jobs/:jobId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await db.job.findUnique({ where: { id: String(req.params.jobId) }, select: { id: true, status: true } });
  if (!job || job.status === "DRAFT" || job.status === "ARCHIVED")
    throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  await db.savedJob.upsert({
    where: { userId_jobId: { userId: req.user!.id, jobId: job.id } },
    update: {}, create: { userId: req.user!.id, jobId: job.id },
  });
  res.json({ item: { jobId: job.id, saved: true } });
}));
router.delete("/api/v1/me/saved-jobs/:jobId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  await db.savedJob.deleteMany({ where: { userId: req.user!.id, jobId: String(req.params.jobId) } });
  res.status(204).send();
}));

// ---------- Job alerts (stored preferences; delivery is configured-only) ----------
const alertBody = z.object({
  name: z.string().min(1).max(120),
  query: z.string().max(100).optional().default(""),
  filters: z.record(z.string(), z.unknown()).optional(),
  frequency: z.enum(["daily", "weekly"]).optional().default("weekly"),
  active: z.boolean().optional().default(true),
});
router.get("/api/v1/me/job-alerts", requireAuth, asyncHandler(async (req, res) => {
  const items = await db.jobAlert.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } });
  res.json({ items, deliveryNote: "Alerts are saved preferences. Email delivery runs only when a mail provider is configured." });
}));
router.post("/api/v1/me/job-alerts", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(alertBody, req.body);
  const item = await db.jobAlert.create({
    data: { userId: req.user!.id, name: cleanText(body.name, 120), query: cleanText(body.query, 100), filters: body.filters as never, frequency: body.frequency, active: body.active },
  });
  res.status(201).json({ item });
}));
router.patch("/api/v1/me/job-alerts/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(alertBody.partial(), req.body);
  const updated = await db.jobAlert.updateMany({
    where: { id: String(req.params.id), userId: req.user!.id },
    data: {
      ...(body.name !== undefined ? { name: cleanText(body.name, 120) } : {}),
      ...(body.query !== undefined ? { query: cleanText(body.query, 100) } : {}),
      ...(body.filters !== undefined ? { filters: body.filters as never } : {}),
      ...(body.frequency !== undefined ? { frequency: body.frequency } : {}),
      ...(body.active !== undefined ? { active: body.active } : {}),
    },
  });
  if (!updated.count) throw new NotFoundError("ALERT_NOT_FOUND", "Alert not found.");
  const item = await db.jobAlert.findUniqueOrThrow({ where: { id: String(req.params.id) } });
  res.json({ item });
}));
router.delete("/api/v1/me/job-alerts/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const deleted = await db.jobAlert.deleteMany({ where: { id: String(req.params.id), userId: req.user!.id } });
  if (!deleted.count) throw new NotFoundError("ALERT_NOT_FOUND", "Alert not found.");
  res.status(204).send();
}));

export { ForbiddenError, type JobStatus };
