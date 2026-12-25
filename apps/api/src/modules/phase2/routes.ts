import { randomUUID } from "node:crypto";
import { Router, type Request } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { checkDbConnection, db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import {
  assertOwnerOrRole,
  requireAuth,
} from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  asPrismaKnownError,
  isUniqueViolation,
} from "../../shared/errors.js";
import {
  evaluateAchievements,
  recordActivity,
} from "../activity/service.js";
import { createReviewRequest } from "../reviews/core.js";
import {
  isSafeExternalUrl,
  sanitizeNoteContent,
  sanitizeString,
} from "../../shared/security.js";

// Phase 2 real APIs: PostgreSQL via Prisma, Better Auth sessions,
// server-side authorization. Mounted before legacy 501 stubs.
// B00 hardening: typed errors via central handler (same codes/statuses/
// fields as before, additive success/message/requestId), sensitive-write
// rate limits, atomic note revision, claim race → 409, submission-id
// collision retry, additive pagination meta on list endpoints.

export const router = Router();

const MAX_Q_LENGTH = 100;
const MAX_PAGE_LIMIT = 100;

function parseQuery(req: Request): string {
  const q = String(req.query.q ?? "");
  if (q.length > MAX_Q_LENGTH) {
    throw new ValidationError(
      "INVALID_QUERY",
      `Search query must be at most ${MAX_Q_LENGTH} characters.`,
    );
  }
  return q;
}

interface Pagination {
  limit?: number;
  offset: number;
}

/** Additive pagination: absent params preserve pre-B00 behaviour (all rows). */
function parsePagination(req: Request): Pagination {
  const rawLimit = req.query.limit;
  const rawOffset = req.query.offset;
  let limit: number | undefined;
  let offset = 0;
  if (rawLimit !== undefined) {
    limit = Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_LIMIT) {
      throw new ValidationError(
        "INVALID_PAGINATION",
        `limit must be an integer between 1 and ${MAX_PAGE_LIMIT}.`,
      );
    }
  }
  if (rawOffset !== undefined) {
    offset = Number(rawOffset);
    if (!Number.isInteger(offset) || offset < 0) {
      throw new ValidationError(
        "INVALID_PAGINATION",
        "offset must be a non-negative integer.",
      );
    }
  }
  return { limit, offset };
}

function pageMeta(total: number, returned: number, page: Pagination) {
  return {
    total,
    limit: page.limit ?? total,
    offset: page.offset,
    hasMore: page.offset + returned < total,
  };
}

router.get(
  "/api/v1/health/db",
  asyncHandler(async (_req, res) => {
    // Shape preserved from pre-B00 (no error code field here).
    if (await checkDbConnection()) {
      res.json({ status: "ok", db: "connected" });
    } else {
      res.status(503).json({ status: "error", db: "unavailable" });
    }
  }),
);

// Public catalogue (DB-backed)
router.get(
  "/api/v1/learning-paths",
  asyncHandler(async (req, res) => {
    const page = parsePagination(req);
    const [items, total] = await Promise.all([
      db.learningPath.findMany({
        where: { status: { in: ["live", "coming-soon"] } },
        include: { topics: { where: { status: "live" }, orderBy: { position: "asc" } } },
        orderBy: { title: "asc" },
        take: page.limit,
        skip: page.offset,
      }),
      db.learningPath.count({ where: { status: { in: ["live", "coming-soon"] } } }),
    ]);
    res.json({ items, meta: pageMeta(total, items.length, page) });
  }),
);
router.get(
  "/api/v1/courses",
  asyncHandler(async (req, res) => {
    const page = parsePagination(req);
    const [items, total] = await Promise.all([
      db.learningPath.findMany({
        orderBy: { title: "asc" },
        take: page.limit,
        skip: page.offset,
      }),
      db.learningPath.count(),
    ]);
    res.json({ items, meta: pageMeta(total, items.length, page) });
  }),
);
router.get(
  "/api/v1/tasks",
  asyncHandler(async (req, res) => {
    const q = parseQuery(req);
    const page = parsePagination(req);
    const where = q
      ? { title: { contains: q, mode: "insensitive" as const } }
      : undefined;
    const [items, total] = await Promise.all([
      db.contributionTask.findMany({
        where,
        orderBy: { id: "asc" },
        take: page.limit,
        skip: page.offset,
      }),
      db.contributionTask.count({ where }),
    ]);
    res.json({ items, meta: pageMeta(total, items.length, page) });
  }),
);
router.get(
  "/api/v1/tasks/:id",
  asyncHandler(async (req, res) => {
    const task = await db.contributionTask.findUnique({
      where: { id: String(req.params.id).toUpperCase() },
    });
    if (!task) throw new NotFoundError("TASK_NOT_FOUND", "Task not found.");
    res.json({ item: task });
  }),
);
router.get(
  "/api/v1/resources",
  asyncHandler(async (req, res) => {
    const q = parseQuery(req);
    const page = parsePagination(req);
    const where = q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : undefined;
    const [items, total] = await Promise.all([
      db.resource.findMany({
        where,
        orderBy: { title: "asc" },
        take: page.limit,
        skip: page.offset,
      }),
      db.resource.count({ where }),
    ]);
    res.json({ items, meta: pageMeta(total, items.length, page) });
  }),
);

// Authenticated
router.use("/api/v1/users", requireAuth);
router.get(
  "/api/v1/users/me",
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  }),
);
router.get(
  "/api/v1/dashboard",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const [enrollments, completed, submissions, evidence, notifications] =
      await Promise.all([
        db.enrollment.count({ where: { userId } }),
        db.topicProgress.count({ where: { userId, status: "completed" } }),
        db.submission.count({ where: { contributorId: userId } }),
        db.skillEvidence.count({
          where: { submission: { contributorId: userId } },
        }),
        db.notification.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
      ]);
    res.json({
      enrollments,
      completedLessons: completed,
      submissions,
      evidence,
      notifications,
    });
  }),
);
router.post(
  "/api/v1/courses/:slug/enroll",
  requireAuth,
  asyncHandler(async (req, res) => {
    const path = await db.learningPath.findUnique({
      where: { slug: String(req.params.slug) },
    });
    if (!path) throw new NotFoundError("PATH_NOT_FOUND", "Path not found.");
    if (path.status !== "live") {
      throw new ConflictError("PATH_NOT_LIVE", "Path is not live yet.");
    }
    const enrollment = await db.$transaction(async (tx) => {
      const e = await tx.enrollment.upsert({
        where: { userId_pathId: { userId: req.user!.id, pathId: path.id } },
        update: {},
        create: { userId: req.user!.id, pathId: path.id },
      });
      await recordActivity(tx, {
        userId: req.user!.id,
        type: "course_enrolled",
        entityType: "learning_path",
        entityId: path.id,
        title: path.title,
        idempotencyKey: `course_enrolled:${path.id}`,
        occurredAt: e.createdAt,
        metadata: { slug: path.slug },
      });
      await evaluateAchievements(tx, req.user!.id);
      return e;
    });
    res.status(201).json({ item: enrollment });
  }),
);
router.post(
  "/api/v1/lessons/:slug/complete",
  requireAuth,
  asyncHandler(async (req, res) => {
    const topic = await db.topic.findFirst({
      where: { slug: String(req.params.slug), status: "live", editorialStatus: "PUBLISHED" },
      include: { publishedVersion: { select: { versionNumber: true } } },
    });
    if (!topic) throw new NotFoundError("LESSON_NOT_FOUND", "Lesson not found.");
    const progress = await db.$transaction(async (tx) => {
      const existing = await tx.topicProgress.findUnique({
        where: { userId_topicId: { userId: req.user!.id, topicId: topic.id } },
      });
      const completedAt =
        existing?.status === "completed" && existing.completedAt
          ? existing.completedAt
          : new Date();
      const pr = await tx.topicProgress.upsert({
        where: { userId_topicId: { userId: req.user!.id, topicId: topic.id } },
        update: {
          status: "completed", completedAt,
          completedVersionNumber: topic.publishedVersion?.versionNumber ?? existing?.completedVersionNumber ?? null,
        },
        create: {
          userId: req.user!.id,
          topicId: topic.id,
          status: "completed",
          completedAt,
          completedVersionNumber: topic.publishedVersion?.versionNumber ?? null,
        },
      });
      await recordActivity(tx, {
        userId: req.user!.id,
        type: "lesson_completed",
        entityType: "topic",
        entityId: topic.id,
        title: topic.title,
        idempotencyKey: `lesson_completed:${topic.id}`,
        occurredAt: completedAt,
        metadata: { slug: topic.slug },
      });
      await evaluateAchievements(tx, req.user!.id);
      return pr;
    });
    res.json({ item: progress });
  }),
);
router.post(
  "/api/v1/lessons/:slug/bookmark",
  requireAuth,
  asyncHandler(async (req, res) => {
    const topic = await db.topic.findFirst({
      where: { slug: String(req.params.slug), status: "live", editorialStatus: "PUBLISHED" },
      include: { publishedVersion: { select: { versionNumber: true } } },
    });
    if (!topic) throw new NotFoundError("LESSON_NOT_FOUND", "Lesson not found.");
    await db.lessonBookmark.upsert({
      where: { userId_topicId: { userId: req.user!.id, topicId: topic.id } },
      update: {},
      create: { userId: req.user!.id, topicId: topic.id },
    });
    res.status(201).json({ ok: true });
  }),
);
const quizSchema = z.object({ answer: z.string().min(1).max(200) });
router.post(
  "/api/v1/lessons/:slug/quiz",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const parsed = quizSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_ANSWER", "Invalid quiz answer.");
    }
    const topic = await db.topic.findFirst({
      where: { slug: String(req.params.slug), status: "live", editorialStatus: "PUBLISHED" },
      include: { publishedVersion: { select: { versionNumber: true } } },
    });
    if (!topic) throw new NotFoundError("LESSON_NOT_FOUND", "Lesson not found.");
    // Closures predict-output answer; server-authoritative scoring.
    const correct = parsed.data.answer.replace(/\s/g, "") === "1,2,1";
    const attempt = await db.$transaction(async (tx) => {
      const a = await tx.quizAttempt.create({
        data: {
          userId: req.user!.id,
          topicId: topic.id,
          answer: parsed.data.answer,
          correct,
        },
      });
      await recordActivity(tx, {
        userId: req.user!.id,
        type: "quiz_attempted",
        entityType: "topic",
        entityId: topic.id,
        title: topic.title,
        idempotencyKey: `quiz_attempted:${a.id}`,
        occurredAt: a.createdAt,
        metadata: { slug: topic.slug, correct },
      });
      await evaluateAchievements(tx, req.user!.id);
      return a;
    });
    res.status(201).json({ item: attempt, correct });
  }),
);

// Workspace notes (ownership enforced)
router.get(
  "/api/v1/notes",
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = parsePagination(req);
    const where = { userId: req.user!.id, deletedAt: null };
    const [items, total] = await Promise.all([
      db.note.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        take: page.limit,
        skip: page.offset,
      }),
      db.note.count({ where }),
    ]);
    res.json({ items, meta: pageMeta(total, items.length, page) });
  }),
);
const noteSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.unknown().optional(),
  notebook: z.string().max(100).optional(),
  tags: z.array(z.string()).max(20).optional(),
});
router.post(
  "/api/v1/notes",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = noteSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_NOTE", "Invalid note.");
    }
    const note = await db.note.create({
      data: {
        userId: req.user!.id,
        title: sanitizeString(parsed.data.title),
        content: (sanitizeNoteContent(parsed.data.content ?? {}) ??
          {}) as Prisma.InputJsonValue,
        notebook: parsed.data.notebook
          ? sanitizeString(parsed.data.notebook)
          : undefined,
        tags: (parsed.data.tags ?? []).map(sanitizeString),
      },
    });
    res.status(201).json({ item: note });
  }),
);
router.patch(
  "/api/v1/notes/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.note.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new NotFoundError("NOTE_NOT_FOUND", "Note not found.");
    const parsed = noteSchema
      .partial()
      .extend({ revision: z.number().int() })
      .safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_NOTE", "Invalid note.");
    }
    const { revision: expectedRevision, ...patch } = parsed.data;
    const data: Prisma.NoteUpdateManyMutationInput = {
      revision: expectedRevision + 1,
    };
    if (patch.title !== undefined) data.title = sanitizeString(patch.title);
    if (patch.content !== undefined) {
      data.content = (sanitizeNoteContent(patch.content) ??
        {}) as Prisma.InputJsonValue;
    }
    if (patch.notebook !== undefined) {
      data.notebook = sanitizeString(patch.notebook);
    }
    if (patch.tags !== undefined) data.tags = patch.tags.map(sanitizeString);
    // Atomic optimistic lock: the update only lands if the stored revision
    // still equals the client's expected revision.
    const updated = await db.note.updateMany({
      where: {
        id: existing.id,
        userId: req.user!.id,
        revision: expectedRevision,
      },
      data,
    });
    if (updated.count === 0) {
      const current = await db.note.findFirst({
        where: { id: existing.id, userId: req.user!.id },
      });
      if (!current) throw new NotFoundError("NOTE_NOT_FOUND", "Note not found.");
      throw new ConflictError("REVISION_CONFLICT", "Note was modified.", {
        currentRevision: current.revision,
      });
    }
    const note = await db.note.findUnique({ where: { id: existing.id } });
    res.json({ item: note });
  }),
);
router.delete(
  "/api/v1/notes/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.note.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new NotFoundError("NOTE_NOT_FOUND", "Note not found.");
    await db.note.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
    res.status(204).send();
  }),
);

// Resources / collections
router.post(
  "/api/v1/resources/:id/save",
  requireAuth,
  asyncHandler(async (req, res) => {
    const resource = await db.resource.findUnique({
      where: { id: String(req.params.id) },
    });
    if (!resource) {
      throw new NotFoundError("RESOURCE_NOT_FOUND", "Resource not found.");
    }
    await db.$transaction(async (tx) => {
      const saved = await tx.savedResource.upsert({
        where: {
          userId_resourceId: { userId: req.user!.id, resourceId: resource.id },
        },
        update: {},
        create: { userId: req.user!.id, resourceId: resource.id },
      });
      await recordActivity(tx, {
        userId: req.user!.id,
        type: "resource_saved",
        entityType: "resource",
        entityId: resource.id,
        title: resource.title,
        idempotencyKey: `resource_saved:${resource.id}`,
        occurredAt: saved.createdAt,
      });
    });
    res.status(201).json({ ok: true });
  }),
);
router.get(
  "/api/v1/collections",
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = parsePagination(req);
    const where = { userId: req.user!.id };
    const [items, total] = await Promise.all([
      db.collection.findMany({
        where,
        include: { items: { include: { resource: true } } },
        take: page.limit,
        skip: page.offset,
      }),
      db.collection.count({ where }),
    ]);
    res.json({ items, meta: pageMeta(total, items.length, page) });
  }),
);
router.post(
  "/api/v1/collections",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = z.object({ title: z.string().min(3).max(120) }).safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_COLLECTION", "Invalid collection.");
    }
    res.status(201).json({
      item: await db.collection.create({
        data: { userId: req.user!.id, title: parsed.data.title },
      }),
    });
  }),
);
router.post(
  "/api/v1/collections/:id/resources",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = z.object({ resourceId: z.string().min(1) }).safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_RESOURCE", "Invalid resource.");
    }
    const collection = await db.collection.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!collection) {
      throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
    }
    await db.collectionItem.upsert({
      where: {
        collectionId_resourceId: {
          collectionId: collection.id,
          resourceId: parsed.data.resourceId,
        },
      },
      update: {},
      create: { collectionId: collection.id, resourceId: parsed.data.resourceId },
    });
    res.status(201).json({ ok: true });
  }),
);
router.post(
  "/api/v1/resource-submissions",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({ title: z.string().min(3).max(200), url: z.string().url() })
      .safeParse(req.body);
    if (!parsed.success || !isSafeExternalUrl(parsed.data.url)) {
      throw new ValidationError(
        "INVALID_SUBMISSION",
        "Invalid resource submission.",
      );
    }
    const item = await db.$transaction(async (tx) => {
      const created = await tx.resourceSubmission.create({
        data: { userId: req.user!.id, ...parsed.data },
      });
      await recordActivity(tx, {
        userId: req.user!.id,
        type: "resource_submitted",
        entityType: "resource_submission",
        entityId: created.id,
        title: created.title,
        idempotencyKey: `resource_submitted:${created.id}`,
        occurredAt: created.createdAt,
      });
      return created;
    });
    res.status(201).json({ item });
  }),
);

// Contribution workflow
router.post(
  "/api/v1/tasks/:id/claim",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const taskId = String(req.params.id).toUpperCase();
    const task = await db.contributionTask.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundError("TASK_NOT_FOUND", "Task not found.");
    const existing = await db.submission.findFirst({
      where: { taskId, contributorId: req.user!.id, status: { not: "rejected" } },
    });
    if (existing) {
      throw new ConflictError("ALREADY_CLAIMED", "Task already claimed.", {
        submissionId: existing.id,
      });
    }
    const digits = taskId.replace(/\D/g, "");
    const count = await db.submission.count();
    let lastError: unknown;
    // Retry only on submission-id collision (count-based id race); a
    // TaskClaim unique violation is a genuine double-claim → 409.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const id =
        attempt === 0
          ? `SUB-${digits}${count + 1}`
          : `SUB-${digits}${count + 1}-${randomUUID().slice(0, 6).toUpperCase()}`;
      try {
        const submission = await db.$transaction(async (tx) => {
          const claim = await tx.taskClaim.create({
            data: { userId: req.user!.id, taskId },
          });
          await recordActivity(tx, {
            userId: req.user!.id,
            type: "task_claimed",
            entityType: "task",
            entityId: taskId,
            title: task.title,
            idempotencyKey: `task_claimed:${taskId}`,
            occurredAt: claim.createdAt,
          });
          await evaluateAchievements(tx, req.user!.id);
          return tx.submission.create({
            data: {
              id,
              taskId,
              contributorId: req.user!.id,
              status: "claimed",
              criteria: Array(10).fill(false),
            },
          });
        });
        res.status(201).json({ item: submission });
        return;
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        lastError = err;
        const target = asPrismaKnownError(err)?.meta?.target;
        const targetText = Array.isArray(target)
          ? target.join(",")
          : String(target ?? "");
        const claimRace = /taskId|userId|TaskClaim/i.test(targetText);
        const idCollision = /(^|,|\b)id(\b|,|$)|Submission_pkey/i.test(targetText);
        if (claimRace && !idCollision) {
          const raced = await db.submission.findFirst({
            where: { taskId, contributorId: req.user!.id },
          });
          throw new ConflictError("ALREADY_CLAIMED", "Task already claimed.", {
            ...(raced ? { submissionId: raced.id } : {}),
          });
        }
        if (!idCollision) {
          // Ambiguous constraint: if our claim now exists, it was a claim
          // race; otherwise treat as an id collision and retry suffixed.
          const claim = await db.taskClaim.findFirst({
            where: { userId: req.user!.id, taskId },
          });
          if (claim) {
            const raced = await db.submission.findFirst({
              where: { taskId, contributorId: req.user!.id },
            });
            throw new ConflictError("ALREADY_CLAIMED", "Task already claimed.", {
              ...(raced ? { submissionId: raced.id } : {}),
            });
          }
        }
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new ConflictError("ALREADY_CLAIMED", "Task already claimed.");
  }),
);
const revisionSchema = z.object({
  prUrl: z.string().regex(/^https:\/\/github\.com\/.+\/pull\/\d+/),
  summary: z.string().min(10).max(2000),
  artifacts: z.string().max(500).optional(),
  acSelf: z.number().int().min(0).max(10),
});
router.post(
  "/api/v1/submissions/:id/revisions",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const parsed = revisionSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_REVISION", "Invalid revision.");
    }
    const sub = await db.submission.findFirst({
      where: {
        id: String(req.params.id).toUpperCase(),
        contributorId: req.user!.id,
      },
      include: { revisions: true },
    });
    if (!sub) {
      throw new NotFoundError("SUBMISSION_NOT_FOUND", "Submission not found.");
    }
    if (sub.projectEnrollmentId) {
      // B02: project revisions enforce readiness eligibility in the adapter.
      throw new ConflictError(
        "PROJECT_SUBMISSION",
        "Submit project revisions via /api/v1/users/me/projects/:id/submission/revisions.",
      );
    }
    if (!["claimed", "changes-requested"].includes(sub.status)) {
      throw new ConflictError("INVALID_STATE", "Invalid submission state.", {
        status: sub.status,
      });
    }
    const revision = await db.$transaction(async (tx) => {
      const r = await tx.submissionRevision.create({
        data: {
          submissionId: sub.id,
          n: sub.revisions.length + 1,
          ...parsed.data,
          artifacts: parsed.data.artifacts ?? "",
        },
      });
      await tx.submission.update({
        where: { id: sub.id },
        data: { status: "submitted" },
      });
      // B03: every submitted revision opens exactly one review cycle.
      const task = sub.taskId
        ? await tx.contributionTask.findUnique({
            where: { id: sub.taskId },
            select: { title: true },
          })
        : null;
      await createReviewRequest(tx, {
        submissionId: sub.id,
        revisionId: r.id,
        revisionN: r.n,
        domain: "contribution",
        contributorId: req.user!.id,
        title: task?.title ?? sub.taskId ?? sub.id,
        contributorHref: `/submissions/${sub.id.toLowerCase()}`,
      });
      await recordActivity(tx, {
        userId: req.user!.id,
        type: "review_requested",
        entityType: "submission",
        entityId: sub.id,
        title: task?.title ?? sub.taskId ?? sub.id,
        idempotencyKey: `review_requested:${r.id}`,
        occurredAt: r.createdAt,
        metadata: { taskId: sub.taskId ?? undefined, n: r.n },
      });
      await recordActivity(tx, {
        userId: req.user!.id,
        type: "submission_revision",
        entityType: "submission",
        entityId: sub.id,
        title: sub.taskId ?? sub.id,
        idempotencyKey: `submission_revision:${r.id}`,
        occurredAt: r.createdAt,
        metadata: { taskId: sub.taskId ?? undefined, n: r.n },
      });
      await evaluateAchievements(tx, req.user!.id);
      return r;
    });
    res.status(201).json({ item: revision });
  }),
);
router.get(
  "/api/v1/submissions/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const sub = await db.submission.findUnique({
      where: { id: String(req.params.id).toUpperCase() },
      include: {
        revisions: { orderBy: { n: "asc" } },
        feedback: { where: { visibility: "published" }, orderBy: { createdAt: "asc" } },
        evidence: true,
        task: true,
        projectEnrollment: {
          include: { project: { select: { id: true, slug: true, title: true } } },
        },
      },
    });
    if (!sub) {
      throw new NotFoundError("SUBMISSION_NOT_FOUND", "Submission not found.");
    }
    assertOwnerOrRole(req, sub.contributorId, ["reviewer", "admin"]);
    res.json({ item: sub });
  }),
);
router.post(
  "/api/v1/submissions/:id/feedback-responses",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        feedbackId: z.string().min(1),
        response: z.string().min(1).max(2000),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_RESPONSE", "Invalid response.");
    }
    const sub = await db.submission.findFirst({
      where: {
        id: String(req.params.id).toUpperCase(),
        contributorId: req.user!.id,
      },
    });
    if (!sub) {
      throw new NotFoundError("SUBMISSION_NOT_FOUND", "Submission not found.");
    }
    const fb = await db.$transaction(async (tx) => {
      const updated = await tx.reviewFeedback.updateMany({
        where: { id: parsed.data.feedbackId, submissionId: sub.id, visibility: "published" },
        data: { response: sanitizeString(parsed.data.response.trim()) },
      });
      if (updated.count) {
        await recordActivity(tx, {
          userId: req.user!.id,
          type: "feedback_responded",
          entityType: "submission",
          entityId: sub.id,
          title: sub.taskId ?? sub.id,
          idempotencyKey: `feedback_responded:${parsed.data.feedbackId}`,
          metadata: { taskId: sub.taskId ?? undefined },
        });
      }
      return updated;
    });
    if (!fb.count) {
      throw new NotFoundError("FEEDBACK_NOT_FOUND", "Feedback not found.");
    }
    res.json({ ok: true });
  }),
);

// Review decision + queue moved to modules/reviews (B03 unified engine).
// The legacy paths POST /reviews/:submissionId/decision and
// GET /reviews/assigned are served there with preserved contracts.

// Evidence / notifications
router.get(
  "/api/v1/evidence/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ev = await db.skillEvidence.findUnique({
      where: { id: String(req.params.id).toUpperCase() },
      include: { submission: true },
    });
    if (!ev) throw new NotFoundError("EVIDENCE_NOT_FOUND", "Evidence not found.");
    // Owner, reviewer/admin, or any authenticated user when not Private.
    const owner = ev.submission.contributorId === req.user!.id;
    const privileged =
      req.user!.role === "reviewer" || req.user!.role === "admin";
    if (!owner && ev.visibility === "Private" && !privileged) {
      throw new ForbiddenError();
    }
    res.json({ item: ev });
  }),
);
router.patch(
  "/api/v1/evidence/:id/visibility",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        visibility: z.enum(["Private", "Shared", "Public"]),
        inPortfolio: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("INVALID_VISIBILITY", "Invalid visibility.");
    }
    const ev = await db.skillEvidence.findFirst({
      where: {
        id: String(req.params.id).toUpperCase(),
        submission: { contributorId: req.user!.id },
      },
    });
    if (!ev) throw new NotFoundError("EVIDENCE_NOT_FOUND", "Evidence not found.");
    res.json({
      item: await db.skillEvidence.update({
        where: { id: ev.id },
        data: parsed.data,
      }),
    });
  }),
);
router.post(
  "/api/v1/evidence/:id/revoke",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ev = await db.skillEvidence.findFirst({
      where: {
        id: String(req.params.id).toUpperCase(),
        submission: { contributorId: req.user!.id },
      },
    });
    if (!ev) throw new NotFoundError("EVIDENCE_NOT_FOUND", "Evidence not found.");
    res.json({
      item: await db.skillEvidence.update({
        where: { id: ev.id },
        data: { visibility: "Private", shareRevoked: true },
      }),
    });
  }),
);
// B08: /api/v1/notifications is owned by modules/notifications/routes.ts
// (preference-gated creation, categories, cursor pagination).

// Full server state for frontend hydration (M10)
router.get(
  "/api/v1/users/me/state",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const [
      enrollments,
      progress,
      bookmarks,
      saved,
      collections,
      submissions,
      notifications,
      notes,
    ] = await Promise.all([
      db.enrollment.findMany({ where: { userId }, include: { path: true } }),
      db.topicProgress.findMany({
        where: { userId, status: "completed" },
        include: { topic: true },
      }),
      db.lessonBookmark.findMany({ where: { userId }, include: { topic: true } }),
      db.savedResource.findMany({ where: { userId }, include: { resource: true } }),
      db.collection.findMany({
        where: { userId },
        include: { items: { include: { resource: true } } },
      }),
      db.submission.findMany({
        where: {
          OR: [
            { contributorId: userId },
            ...(req.user!.role === "reviewer" || req.user!.role === "admin"
              ? [
                  {
                    status: {
                      in: [
                        "submitted",
                        "under-review",
                        "accepted",
                        "changes-requested",
                      ],
                    },
                  },
                ]
              : []),
          ],
        },
        include: {
          revisions: { orderBy: { n: "asc" } },
          feedback: { where: { visibility: "published" }, orderBy: { createdAt: "asc" } },
          evidence: true,
          projectEnrollment: {
            include: { project: { select: { id: true, slug: true, title: true } } },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      db.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      }),
      db.note.findMany({
        where: { userId, deletedAt: null },
        orderBy: { updatedAt: "desc" },
      }),
    ]);
    res.json({
      user: req.user,
      enrolled: enrollments.map((e) => e.path.slug),
      completedLessons: progress.map((p) => p.topic.slug),
      bookmarks: bookmarks.map((b) => b.topic.slug),
      savedResources: saved.map((s) => s.resource.title),
      collections: collections.map((c) => ({
        id: c.id,
        title: c.title,
        items: c.items.map((i) => i.resource.title),
      })),
      submissions,
      notifications,
      notes,
    });
  }),
);
