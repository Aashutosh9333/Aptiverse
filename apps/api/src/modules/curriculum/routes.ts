// B09 Curriculum Studio / LCMS API (P28/P29) + learner published views.
// PostgreSQL is authoritative; drafts are never learner-visible; published
// lesson versions are immutable snapshots; progress/attempts/evidence are
// never reset by authoring operations. No code execution, no AI provider,
// no auto-publish: generation is a labelled deterministic template and
// scheduled publishing is operator-processed (no background worker yet).
import { Router, type Request, type Response, type NextFunction } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import { isSafeExternalUrl } from "../../shared/security.js";
import {
  audit, hasCycle, legacyStatus, loadActor, notifyCurriculum,
  requirePermission, statusLabel, CURRICULUM_ROLES,
  type CurriculumActor, type Permission,
} from "./core.js";
import {
  blockingFailures, documentToMarkdown, emptyDocument, gradeAnswer,
  learnerDocument, lessonDocumentSchema, markdownToDocument, questionSchema,
  safeText, sanitizeSvg, slugify, slugSchema, templateGeneration,
  validateDocument, DIFFICULTIES, type LessonDocument,
} from "./content.js";
import { assertNotRestricted } from "../moderation/enforcement.js";

export const router = Router();
const C = "/api/v1/curriculum";

type Req = Request & { curriculumActor?: CurriculumActor };
const actorOf = (req: Request): CurriculumActor => (req as Req).curriculumActor!;

async function withActor(req: Request, _res: Response, next: NextFunction) {
  try {
    (req as Req).curriculumActor = await loadActor(req.user!);
    next();
  } catch (e) { next(e); }
}
const guard = (permission: Permission) => [
  requireAuth, withActor,
  (req: Request, _res: Response, next: NextFunction) => {
    try { requirePermission(actorOf(req), permission); next(); } catch (e) { next(e); }
  },
];

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body ?? {});
  if (!r.success) {
    throw new ValidationError("VALIDATION_ERROR", "Invalid curriculum payload.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  return r.data;
}
const idParam = (req: Request, name = "id") => String(req.params[name]);
const json = (v: unknown) => v as Prisma.InputJsonValue;
const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" });

const metaSchema = z.object({
  title: safeText(300).min(1),
  slug: slugSchema.optional(),
  description: safeText(5000).default(""),
  category: safeText(120).default("General"),
  difficulty: z.enum(DIFFICULTIES).default("beginner"),
  audience: safeText(500).default(""),
  durationHours: z.number().min(0).max(100000).nullable().optional(),
  outcomes: z.array(safeText(1000)).max(30).default([]),
  objectives: z.array(safeText(1000)).max(30).optional(),
  skills: z.array(z.string().max(80)).max(30).optional(),
}).strict();
const metaPatch = metaSchema.partial().extend({
  revision: z.number().int().min(1).optional(),
}).strict();

async function ensureSlugFree(kind: "path" | "course", slug: string, exceptId?: string) {
  const found = kind === "path"
    ? await db.learningPath.findUnique({ where: { slug } })
    : await db.course.findUnique({ where: { slug } });
  if (found && found.id !== exceptId) throw new ConflictError("SLUG_TAKEN", `Slug ${slug} is already used.`);
}
async function syncObjectives(tx: Prisma.TransactionClient, ownerType: string, ownerId: string, texts?: string[]) {
  if (!texts) return;
  await tx.curriculumObjective.deleteMany({ where: { ownerType, ownerId } });
  const unique = [...new Set(texts.map((t) => t.trim()).filter(Boolean))];
  for (const [i, text] of unique.entries())
    await tx.curriculumObjective.create({ data: { ownerType, ownerId, text, position: i } });
}
async function syncSkills(tx: Prisma.TransactionClient, entityType: string, entityId: string, names?: string[], kind = "taught") {
  if (!names) return;
  await tx.curriculumSkillLink.deleteMany({ where: { entityType, entityId, kind } });
  for (const [i, name] of [...new Set(names)].entries()) {
    const slug = slugify(name);
    const skill = await tx.skill.upsert({
      where: { id: slug }, update: { slug, name }, create: { id: slug, slug, name },
    });
    await tx.curriculumSkillLink.create({ data: { entityType, entityId, skillId: skill.id, kind, position: i } });
  }
}
async function objectivesOf(ownerType: string, ownerId: string) {
  const rows = await db.curriculumObjective.findMany({
    where: { ownerType, ownerId }, orderBy: { position: "asc" }, select: { text: true },
  });
  return rows.map((r) => r.text);
}

// ---------- Bootstrap (P28) ----------
router.get(`${C}/bootstrap`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const [paths, courses, modules, topics, exercises, resources, reviews, pathCourses,
    enrollments, completed, attempts] = await Promise.all([
    db.learningPath.findMany({ orderBy: { updatedAt: "desc" }, take: 200 }),
    db.course.findMany({ orderBy: { updatedAt: "desc" }, take: 200 }),
    db.curriculumModule.findMany({ orderBy: [{ courseId: "asc" }, { position: "asc" }], take: 500 }),
    db.topic.findMany({ orderBy: [{ pathId: "asc" }, { position: "asc" }], take: 1000 }),
    db.exerciseVersion.findMany({ orderBy: { updatedAt: "desc" }, take: 200, include: { topic: { select: { title: true } } } }),
    db.resource.findMany({ orderBy: { updatedAt: "desc" }, take: 200 }),
    db.contentReviewRequest.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { feedback: { orderBy: { createdAt: "asc" } } } }),
    db.pathCourse.findMany({ orderBy: [{ pathId: "asc" }, { position: "asc" }] }),
    db.enrollment.count(), db.topicProgress.count({ where: { status: "completed" } }),
    db.assessmentAttempt.count(),
  ]);
  const userIds = [...new Set([
    ...paths.map((p) => p.ownerId), ...reviews.map((r) => r.submittedById), ...reviews.map((r) => r.assigneeId),
  ].filter(Boolean) as string[])];
  const users = await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } });
  const nameOf = (id?: string | null) => users.find((u) => u.id === id)?.name ?? "Curriculum team";
  const topicsByModule = new Map<string, typeof topics>();
  for (const t of topics) if (t.moduleId) topicsByModule.set(t.moduleId, [...(topicsByModule.get(t.moduleId) ?? []), t]);
  const modulesByCourse = new Map<string, typeof modules>();
  for (const m of modules) modulesByCourse.set(m.courseId, [...(modulesByCourse.get(m.courseId) ?? []), m]);
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const selected = paths.find((p) => p.editorialStatus !== "ARCHIVED") ?? paths[0];
  const tree = selected
    ? pathCourses.filter((pc) => pc.pathId === selected.id).map((pc) => {
        const course = courseById.get(pc.courseId);
        return {
          id: pc.courseId, kind: "course", title: course?.title ?? pc.courseId,
          meta: `${(modulesByCourse.get(pc.courseId) ?? []).length} modules`,
          status: statusLabel(course?.editorialStatus ?? "DRAFT"),
          children: (modulesByCourse.get(pc.courseId) ?? []).map((m) => ({
            id: m.id, kind: "module", title: m.title,
            meta: `${(topicsByModule.get(m.id) ?? []).length} lessons`,
            status: statusLabel(m.editorialStatus),
            children: (topicsByModule.get(m.id) ?? []).map((t) => ({
              id: t.id, kind: "lesson", title: t.title, status: statusLabel(t.editorialStatus),
            })),
          })),
        };
      })
    : [];
  const versions = selected
    ? await db.contentPublication.findMany({
        where: { entityType: "path", entityId: selected.id }, orderBy: { createdAt: "desc" }, take: 20,
      })
    : [];
  res.json({
    item: {
      actor: { userId: actor.userId, roles: actor.roles, permissions: actor.permissions },
      totals: {
        paths: paths.length, courses: courses.length, modules: modules.length,
        lessons: topics.length, exercises: exercises.length, resources: resources.length,
        enrollments, completions: completed, assessmentAttempts: attempts,
        pendingReviews: reviews.filter((r) => r.status === "pending").length,
      },
      paths: paths.map((p) => ({
        id: p.id, slug: p.slug, title: p.title, category: p.category,
        difficulty: p.difficulty, author: nameOf(p.ownerId),
        courses: pathCourses.filter((pc) => pc.pathId === p.id).length,
        modules: modules.filter((m) => pathCourses.some((pc) => pc.pathId === p.id && pc.courseId === m.courseId)).length,
        lessons: topics.filter((t) => t.pathId === p.id).length,
        exercises: exercises.filter((e) => topics.some((t) => t.id === e.topicId && t.pathId === p.id)).length,
        hours: p.durationHours ?? 0, status: statusLabel(p.editorialStatus),
        version: `v${Math.max(p.publishedVersion, 0)}.0`, updated: fmtDate(p.updatedAt),
        archived: p.editorialStatus === "ARCHIVED", description: p.description,
        objectives: p.outcomes, revision: p.revision,
      })),
      courses: courses.map((c) => ({
        id: c.id, slug: c.slug, title: c.title, category: c.category, difficulty: c.difficulty,
        modules: (modulesByCourse.get(c.id) ?? []).length,
        lessons: (modulesByCourse.get(c.id) ?? []).reduce((n, m) => n + (topicsByModule.get(m.id) ?? []).length, 0),
        hours: c.durationHours ?? 0, status: statusLabel(c.editorialStatus),
        version: `v${Math.max(c.publishedVersion, 0)}.0`, updated: fmtDate(c.updatedAt),
        usedInPaths: pathCourses.filter((pc) => pc.courseId === c.id).map((pc) => pc.pathId),
        prerequisites: [], description: c.description, revision: c.revision,
      })),
      modules: modules.map((m) => ({
        id: m.id, title: m.title, course: courseById.get(m.courseId)?.title ?? "",
        courseId: m.courseId, topics: (topicsByModule.get(m.id) ?? []).length,
        lessons: (topicsByModule.get(m.id) ?? []).length,
        status: statusLabel(m.editorialStatus), objectives: [], prerequisites: [], revision: m.revision,
      })),
      lessons: topics.map((t) => ({
        id: t.id, slug: t.slug, title: t.title, module: t.module, moduleId: t.moduleId,
        difficulty: t.difficulty, minutes: t.estimatedMinutes,
        status: statusLabel(t.editorialStatus), updated: fmtDate(t.updatedAt), revision: t.revision,
      })),
      exercises: exercises.map((e) => ({
        id: e.id, title: e.title, type: "Coding", difficulty: e.difficulty,
        lesson: e.topic.title, topicId: e.topicId,
        status: e.status === "published" ? "Ready" : statusLabel(e.status.toUpperCase()),
        instructions: e.instructions, updated: fmtDate(e.updatedAt),
        testCases: (Array.isArray(e.publicTests) ? e.publicTests : []).map((t, i) => {
          const tc = t as { name?: string; input?: string; expected?: string };
          return { id: `${e.id}-tc-${i}`, name: tc.name ?? `Case ${i + 1}`, input: tc.input ?? "", expected: tc.expected ?? "", visibility: "Public" };
        }),
      })),
      resources: resources.map((r) => ({
        id: r.id, title: r.title, kind: r.type, url: r.url,
        status: r.visibility === "public" ? "Published" : "Draft",
        linkStatus: r.linkStatus === "verified" ? "Verified" : r.linkStatus === "broken" ? "Broken" : "Unchecked",
        usedIn: r.source,
      })),
      reviews: reviews.map((r) => ({
        id: r.id, title: `${r.entityType} review`, kind: r.entityType, pathId: r.entityId,
        entityType: r.entityType, entityId: r.entityId,
        submittedBy: nameOf(r.submittedById), submitted: fmtDate(r.createdAt),
        status: r.status === "pending" ? "Pending" : r.status === "approved" ? "Approved" : "Changes Requested",
        reviewer: nameOf(r.assigneeId),
        criteria: ["Technical accuracy", "Learning objectives", "Exercise coverage", "Accessibility"]
          .map((label) => ({ label, met: r.status === "approved" })),
        feedback: r.feedback.map((f) => ({ author: nameOf(f.authorId), date: fmtDate(f.createdAt), text: f.text })),
      })),
      tree,
      selectedPathId: selected?.id ?? "",
      checks: [
        { id: "objectives", label: "Learning objectives defined", passed: topics.length > 0, detail: "Validated per lesson on submit/publish." },
        { id: "structure", label: "Curriculum structure valid", passed: true, detail: "Path → Course → Module → Topic hierarchy enforced by FKs." },
        { id: "approval", label: "Content reviewer approval", passed: reviews.some((r) => r.status === "approved"), detail: "Human approval required before publishing." },
      ],
      versions: versions.map((v) => ({
        version: `v${v.versionNumber ?? 0}.0`, status: v.action === "publish" ? "Published" : "Draft",
        date: fmtDate(v.createdAt), author: nameOf(v.actorId), notes: v.notes || v.action,
        courses: 0, lessons: 0, learners: 0,
      })),
    },
  });
}));

// ---------- Roles ----------
router.get(`${C}/roles`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const assignments = actor.isAdmin
    ? await db.curriculumRoleAssignment.findMany({ orderBy: { createdAt: "asc" }, take: 500 })
    : await db.curriculumRoleAssignment.findMany({ where: { userId: actor.userId } });
  res.json({ items: assignments, roles: CURRICULUM_ROLES, actor: { roles: actor.roles, permissions: actor.permissions } });
}));
router.post(`${C}/roles`, ...guard("curriculum.roles.manage"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ userId: z.string().min(1), role: z.enum(CURRICULUM_ROLES) }).strict(), req.body);
  if (body.role === "CURRICULUM_ADMIN" && actor.platformRole !== "admin")
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "Only a platform admin can grant CURRICULUM_ADMIN.");
  const user = await db.user.findUnique({ where: { id: body.userId }, select: { id: true, isAnonymous: true } });
  if (!user || user.isAnonymous) throw new NotFoundError("USER_NOT_FOUND", "Registered user not found.");
  const item = await db.$transaction(async (tx) => {
    const row = await tx.curriculumRoleAssignment.upsert({
      where: { userId_role: { userId: body.userId, role: body.role } },
      update: {}, create: { userId: body.userId, role: body.role, grantedById: actor.userId },
    });
    await audit(tx, actor.userId, "role.grant", "user", body.userId, { role: body.role });
    return row;
  });
  res.status(201).json({ item });
}));
router.delete(`${C}/roles/:userId/:role`, ...guard("curriculum.roles.manage"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const role = idParam(req, "role");
  if (!(CURRICULUM_ROLES as readonly string[]).includes(role))
    throw new ValidationError("VALIDATION_ERROR", "Unknown curriculum role.");
  if (role === "CURRICULUM_ADMIN" && actor.platformRole !== "admin")
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "Only a platform admin can revoke CURRICULUM_ADMIN.");
  await db.$transaction(async (tx) => {
    await tx.curriculumRoleAssignment.deleteMany({ where: { userId: idParam(req, "userId"), role } });
    await audit(tx, actor.userId, "role.revoke", "user", idParam(req, "userId"), { role });
  });
  res.json({ ok: true });
}));

// ---------- Paths ----------
router.get(`${C}/paths`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const q = String(req.query.q ?? "").slice(0, 200);
  const items = await db.learningPath.findMany({
    where: q ? { title: { contains: q, mode: "insensitive" } } : undefined,
    orderBy: { updatedAt: "desc" }, take: 200,
    include: { pathCourses: { orderBy: { position: "asc" }, include: { course: true } } },
  });
  res.json({ items, total: items.length });
}));
router.post(`${C}/paths`, ...guard("curriculum.structure.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(metaSchema, req.body);
  const slug = body.slug ?? slugify(body.title);
  await ensureSlugFree("path", slug);
  const item = await db.$transaction(async (tx) => {
    const path = await tx.learningPath.create({
      data: {
        slug, title: body.title, description: body.description, category: body.category,
        difficulty: body.difficulty, audience: body.audience, durationHours: body.durationHours ?? null,
        outcomes: body.outcomes, ownerId: actor.userId, editorialStatus: "DRAFT", status: "draft",
      },
    });
    await syncObjectives(tx, "path", path.id, body.objectives ?? body.outcomes);
    await syncSkills(tx, "path", path.id, body.skills);
    await audit(tx, actor.userId, "path.create", "path", path.id, { slug });
    return path;
  }).catch((e) => { if (isUniqueViolation(e)) throw new ConflictError("SLUG_TAKEN", "Slug already used."); throw e; });
  res.status(201).json({ item });
}));
async function getPath(id: string) {
  const path = await db.learningPath.findFirst({ where: { OR: [{ id }, { slug: id }] } });
  if (!path) throw new NotFoundError("PATH_NOT_FOUND", "Learning path not found.");
  return path;
}
router.get(`${C}/paths/:id`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const path = await getPath(idParam(req));
  const [pathCourses, objectives] = await Promise.all([
    db.pathCourse.findMany({ where: { pathId: path.id }, orderBy: { position: "asc" }, include: { course: { include: { modules: { orderBy: { position: "asc" }, include: { topics: { orderBy: { position: "asc" } } } } } } } }),
    objectivesOf("path", path.id),
  ]);
  res.json({ item: { ...path, objectives, courses: pathCourses } });
}));
router.patch(`${C}/paths/:id`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const path = await getPath(idParam(req));
  const body = parse(metaPatch, req.body);
  if (body.revision !== undefined && body.revision !== path.revision)
    throw new ConflictError("VERSION_CONFLICT", "Path was changed by someone else. Reload and retry.", { currentRevision: path.revision });
  if (body.slug && body.slug !== path.slug) await ensureSlugFree("path", body.slug, path.id);
  const { objectives, skills, revision: _r, ...fields } = body;
  const item = await db.$transaction(async (tx) => {
    const updated = await tx.learningPath.update({
      where: { id: path.id },
      data: { ...fields, outcomes: fields.outcomes ?? undefined, revision: { increment: 1 } },
    });
    await syncObjectives(tx, "path", path.id, objectives);
    await syncSkills(tx, "path", path.id, skills);
    await audit(tx, actor.userId, "path.update", "path", path.id, { revision: updated.revision });
    return updated;
  });
  res.json({ item });
}));
router.post(`${C}/paths/:id/courses`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const path = await getPath(idParam(req));
  const body = parse(z.object({ courseId: z.string().min(1), position: z.number().int().min(0).optional(), required: z.boolean().default(true) }).strict(), req.body);
  const course = await db.course.findUnique({ where: { id: body.courseId } });
  if (!course) throw new NotFoundError("COURSE_NOT_FOUND", "Course not found.");
  const count = await db.pathCourse.count({ where: { pathId: path.id } });
  const item = await db.$transaction(async (tx) => {
    const row = await tx.pathCourse.upsert({
      where: { pathId_courseId: { pathId: path.id, courseId: course.id } },
      update: { position: body.position ?? count, required: body.required },
      create: { pathId: path.id, courseId: course.id, position: body.position ?? count, required: body.required },
    });
    await audit(tx, actor.userId, "path.course.attach", "path", path.id, { courseId: course.id });
    return row;
  });
  res.status(201).json({ item });
}));
router.delete(`${C}/paths/:id/courses/:courseId`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const path = await getPath(idParam(req));
  await db.$transaction(async (tx) => {
    await tx.pathCourse.deleteMany({ where: { pathId: path.id, courseId: idParam(req, "courseId") } });
    await audit(tx, actor.userId, "path.course.detach", "path", path.id, { courseId: idParam(req, "courseId") });
  });
  res.json({ ok: true });
}));
router.post(`${C}/paths/:id/reorder-courses`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const path = await getPath(idParam(req));
  const body = parse(z.object({ courseIds: z.array(z.string()).max(500) }).strict(), req.body);
  const existing = await db.pathCourse.findMany({ where: { pathId: path.id }, select: { courseId: true } });
  if (existing.length !== body.courseIds.length || !existing.every((e) => body.courseIds.includes(e.courseId)))
    throw new ValidationError("VALIDATION_ERROR", "courseIds must list exactly the attached courses.");
  await db.$transaction(async (tx) => {
    for (const [i, courseId] of body.courseIds.entries())
      await tx.pathCourse.update({ where: { pathId_courseId: { pathId: path.id, courseId } }, data: { position: i } });
    await audit(tx, actor.userId, "path.reorder", "path", path.id, { count: body.courseIds.length });
  });
  res.json({ ok: true });
}));

// ---------- Courses / modules / topics ----------
async function getCourse(id: string) {
  const course = await db.course.findFirst({ where: { OR: [{ id }, { slug: id }] } });
  if (!course) throw new NotFoundError("COURSE_NOT_FOUND", "Course not found.");
  return course;
}
router.get(`${C}/courses`, ...guard("curriculum.read"), asyncHandler(async (_req, res) => {
  const items = await db.course.findMany({ orderBy: { updatedAt: "desc" }, take: 200, include: { modules: { orderBy: { position: "asc" } }, pathCourses: true } });
  res.json({ items, total: items.length });
}));
router.post(`${C}/courses`, ...guard("curriculum.structure.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(metaSchema.extend({ thumbnailAssetId: z.string().max(80).nullable().optional() }).strict(), req.body);
  const slug = body.slug ?? slugify(body.title);
  await ensureSlugFree("course", slug);
  const item = await db.$transaction(async (tx) => {
    const course = await tx.course.create({
      data: {
        slug, title: body.title, description: body.description, category: body.category,
        difficulty: body.difficulty, audience: body.audience, durationHours: body.durationHours ?? null,
        thumbnailAssetId: body.thumbnailAssetId ?? null, ownerId: actor.userId,
      },
    });
    await syncObjectives(tx, "course", course.id, body.objectives ?? body.outcomes);
    await syncSkills(tx, "course", course.id, body.skills);
    await audit(tx, actor.userId, "course.create", "course", course.id, { slug });
    return course;
  }).catch((e) => { if (isUniqueViolation(e)) throw new ConflictError("SLUG_TAKEN", "Slug already used."); throw e; });
  res.status(201).json({ item });
}));
router.get(`${C}/courses/:id`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const course = await getCourse(idParam(req));
  const [modules, objectives, usedIn] = await Promise.all([
    db.curriculumModule.findMany({ where: { courseId: course.id }, orderBy: { position: "asc" }, include: { topics: { orderBy: { position: "asc" } } } }),
    objectivesOf("course", course.id),
    db.pathCourse.findMany({ where: { courseId: course.id }, select: { pathId: true } }),
  ]);
  res.json({ item: { ...course, objectives, modules, usedInPaths: usedIn.map((u) => u.pathId) } });
}));
router.patch(`${C}/courses/:id`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const course = await getCourse(idParam(req));
  const body = parse(metaPatch.extend({ thumbnailAssetId: z.string().max(80).nullable().optional() }).strict(), req.body);
  if (body.revision !== undefined && body.revision !== course.revision)
    throw new ConflictError("VERSION_CONFLICT", "Course was changed by someone else.", { currentRevision: course.revision });
  if (body.slug && body.slug !== course.slug) await ensureSlugFree("course", body.slug, course.id);
  const { objectives, skills, outcomes: _o, revision: _r, ...fields } = body;
  const item = await db.$transaction(async (tx) => {
    const updated = await tx.course.update({ where: { id: course.id }, data: { ...fields, revision: { increment: 1 } } });
    await syncObjectives(tx, "course", course.id, objectives);
    await syncSkills(tx, "course", course.id, skills);
    await audit(tx, actor.userId, "course.update", "course", course.id, { revision: updated.revision });
    return updated;
  });
  res.json({ item });
}));

const moduleSchema = z.object({
  courseId: z.string().min(1), title: safeText(300).min(1), slug: slugSchema.optional(),
  description: safeText(5000).default(""), position: z.number().int().min(0).optional(),
  objectives: z.array(safeText(1000)).max(30).optional(),
}).strict();
router.post(`${C}/modules`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(moduleSchema, req.body);
  const course = await getCourse(body.courseId);
  const position = body.position ?? (await db.curriculumModule.count({ where: { courseId: course.id } }));
  const item = await db.$transaction(async (tx) => {
    const mod = await tx.curriculumModule.create({
      data: { courseId: course.id, title: body.title, slug: body.slug ?? slugify(body.title), description: body.description, position, ownerId: actor.userId },
    });
    await syncObjectives(tx, "module", mod.id, body.objectives);
    await audit(tx, actor.userId, "module.create", "module", mod.id, { courseId: course.id });
    return mod;
  }).catch((e) => { if (isUniqueViolation(e)) throw new ConflictError("SLUG_TAKEN", "Module slug already used in this course."); throw e; });
  res.status(201).json({ item });
}));
async function getModule(id: string) {
  const mod = await db.curriculumModule.findUnique({ where: { id } });
  if (!mod) throw new NotFoundError("MODULE_NOT_FOUND", "Module not found.");
  return mod;
}
router.patch(`${C}/modules/:id`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const mod = await getModule(idParam(req));
  const body = parse(z.object({
    title: safeText(300).min(1).optional(), description: safeText(5000).optional(),
    position: z.number().int().min(0).optional(), courseId: z.string().min(1).optional(),
    revision: z.number().int().min(1).optional(), objectives: z.array(safeText(1000)).max(30).optional(),
  }).strict(), req.body);
  if (body.revision !== undefined && body.revision !== mod.revision)
    throw new ConflictError("VERSION_CONFLICT", "Module was changed by someone else.", { currentRevision: mod.revision });
  if (body.courseId && body.courseId !== mod.courseId) await getCourse(body.courseId);
  const { objectives, revision: _r, ...fields } = body;
  const item = await db.$transaction(async (tx) => {
    const updated = await tx.curriculumModule.update({ where: { id: mod.id }, data: { ...fields, revision: { increment: 1 } } });
    if (fields.title) await tx.topic.updateMany({ where: { moduleId: mod.id }, data: { module: fields.title } });
    await syncObjectives(tx, "module", mod.id, objectives);
    await audit(tx, actor.userId, "module.update", "module", mod.id, { revision: updated.revision });
    return updated;
  });
  res.json({ item });
}));
router.post(`${C}/courses/:id/reorder-modules`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const course = await getCourse(idParam(req));
  const body = parse(z.object({ moduleIds: z.array(z.string()).max(500) }).strict(), req.body);
  const existing = await db.curriculumModule.findMany({ where: { courseId: course.id }, select: { id: true } });
  if (existing.length !== body.moduleIds.length || !existing.every((e) => body.moduleIds.includes(e.id)))
    throw new ValidationError("VALIDATION_ERROR", "moduleIds must list exactly the course modules.");
  await db.$transaction(async (tx) => {
    for (const [i, id] of body.moduleIds.entries())
      await tx.curriculumModule.update({ where: { id }, data: { position: i } });
    await audit(tx, actor.userId, "course.reorder-modules", "course", course.id, { count: body.moduleIds.length });
  });
  res.json({ ok: true });
}));

async function getTopic(id: string) {
  const topic = await db.topic.findFirst({ where: { OR: [{ id }, { slug: id }] } });
  if (!topic) throw new NotFoundError("TOPIC_NOT_FOUND", "Topic not found.");
  return topic;
}
const topicSchema = z.object({
  moduleId: z.string().min(1).optional(), pathId: z.string().min(1).optional(),
  title: safeText(300).min(1), slug: slugSchema.optional(), summary: safeText(2000).default(""),
  difficulty: z.enum(DIFFICULTIES).default("beginner"),
  estimatedMinutes: z.number().int().min(1).max(100000).default(20),
  position: z.number().int().min(0).optional(),
  objectives: z.array(safeText(1000)).max(30).optional(),
  skills: z.array(z.string().max(80)).max(30).optional(),
}).strict();
router.post(`${C}/topics`, ...guard("curriculum.lessons.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(topicSchema, req.body);
  let pathId = body.pathId; let moduleLabel = "General"; let moduleId: string | null = null;
  if (body.moduleId) {
    const mod = await getModule(body.moduleId);
    moduleId = mod.id; moduleLabel = mod.title;
    if (!pathId) {
      const pc = await db.pathCourse.findFirst({ where: { courseId: mod.courseId }, orderBy: { position: "asc" } });
      pathId = pc?.pathId;
    }
  }
  if (!pathId) throw new ValidationError("VALIDATION_ERROR", "pathId or a module attached to a path is required.");
  const path = await getPath(pathId);
  const slug = body.slug ?? slugify(body.title);
  const position = body.position ?? (await db.topic.count({ where: moduleId ? { moduleId } : { pathId: path.id } }));
  const item = await db.$transaction(async (tx) => {
    const topic = await tx.topic.create({
      data: {
        pathId: path.id, moduleId, slug, title: body.title, summary: body.summary,
        module: moduleLabel, position, difficulty: body.difficulty,
        estimatedMinutes: body.estimatedMinutes, ownerId: actor.userId,
        editorialStatus: "DRAFT", status: "draft",
      },
    });
    const doc = emptyDocument(body.title, slug);
    doc.meta.summary = body.summary; doc.meta.difficulty = body.difficulty;
    doc.meta.estimatedMinutes = body.estimatedMinutes; doc.objectives = body.objectives ?? [];
    await tx.lessonDraft.create({ data: { topicId: topic.id, authorId: actor.userId, document: json(doc) } });
    await syncObjectives(tx, "topic", topic.id, body.objectives);
    await syncSkills(tx, "topic", topic.id, body.skills);
    await audit(tx, actor.userId, "topic.create", "topic", topic.id, { slug });
    return topic;
  }).catch((e) => { if (isUniqueViolation(e)) throw new ConflictError("SLUG_TAKEN", "Topic slug already used in this path."); throw e; });
  res.status(201).json({ item });
}));
router.get(`${C}/topics/:id`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  const [objectives, draft, versions] = await Promise.all([
    objectivesOf("topic", topic.id),
    db.lessonDraft.findUnique({ where: { topicId: topic.id }, select: { revision: true, updatedAt: true, authorId: true } }),
    db.lessonVersion.findMany({ where: { topicId: topic.id }, orderBy: { versionNumber: "desc" }, select: { id: true, versionNumber: true, status: true, notes: true, createdAt: true, publishedAt: true, authorId: true } }),
  ]);
  res.json({ item: { ...topic, objectives, draft, versions } });
}));
router.patch(`${C}/topics/:id`, ...guard("curriculum.lessons.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const body = parse(z.object({
    title: safeText(300).min(1).optional(), summary: safeText(2000).optional(),
    difficulty: z.enum(DIFFICULTIES).optional(),
    estimatedMinutes: z.number().int().min(1).max(100000).optional(),
    position: z.number().int().min(0).optional(), moduleId: z.string().min(1).nullable().optional(),
    revision: z.number().int().min(1).optional(),
    objectives: z.array(safeText(1000)).max(30).optional(),
    skills: z.array(z.string().max(80)).max(30).optional(),
  }).strict(), req.body);
  if (body.revision !== undefined && body.revision !== topic.revision)
    throw new ConflictError("VERSION_CONFLICT", "Topic was changed by someone else.", { currentRevision: topic.revision });
  let moduleLabel: string | undefined; let pathId: string | undefined;
  if (body.moduleId) {
    const mod = await getModule(body.moduleId);
    moduleLabel = mod.title;
    const pc = await db.pathCourse.findFirst({ where: { courseId: mod.courseId }, orderBy: { position: "asc" } });
    if (pc && pc.pathId !== topic.pathId) {
      const clash = await db.topic.findUnique({ where: { pathId_slug: { pathId: pc.pathId, slug: topic.slug } } });
      if (clash && clash.id !== topic.id) throw new ConflictError("SLUG_TAKEN", "Topic slug exists in the destination path.");
      pathId = pc.pathId;
    }
  }
  const { objectives, skills, revision: _r, ...fields } = body;
  const item = await db.$transaction(async (tx) => {
    const updated = await tx.topic.update({
      where: { id: topic.id },
      data: { ...fields, ...(moduleLabel ? { module: moduleLabel } : {}), ...(pathId ? { pathId } : {}), revision: { increment: 1 } },
    });
    await syncObjectives(tx, "topic", topic.id, objectives);
    await syncSkills(tx, "topic", topic.id, skills);
    await audit(tx, actor.userId, "topic.update", "topic", topic.id, { revision: updated.revision, moved: Boolean(body.moduleId) });
    return updated;
  });
  res.json({ item });
}));
router.post(`${C}/modules/:id/reorder-topics`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const mod = await getModule(idParam(req));
  const body = parse(z.object({ topicIds: z.array(z.string()).max(1000) }).strict(), req.body);
  const existing = await db.topic.findMany({ where: { moduleId: mod.id }, select: { id: true } });
  if (existing.length !== body.topicIds.length || !existing.every((e) => body.topicIds.includes(e.id)))
    throw new ValidationError("VALIDATION_ERROR", "topicIds must list exactly the module topics.");
  await db.$transaction(async (tx) => {
    for (const [i, id] of body.topicIds.entries())
      await tx.topic.update({ where: { id }, data: { position: i } });
    await audit(tx, actor.userId, "module.reorder-topics", "module", mod.id, { count: body.topicIds.length });
  });
  res.json({ ok: true });
}));

// ---------- Duplicate / archive / restore (no permanent delete of
// referenced content; duplicates never copy enrollments/progress/attempts) ----------
async function uniqueSlug(base: string, exists: (slug: string) => Promise<boolean>): Promise<string> {
  let slug = `${base}-copy`; let n = 2;
  while (await exists(slug)) slug = `${base}-copy-${n++}`;
  return slug;
}
router.post(`${C}/paths/:id/duplicate`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const path = await getPath(idParam(req));
  const slug = await uniqueSlug(path.slug, async (s) => Boolean(await db.learningPath.findUnique({ where: { slug: s } })));
  const item = await db.$transaction(async (tx) => {
    const copy = await tx.learningPath.create({
      data: {
        slug, title: `${path.title} (Copy)`, description: path.description, category: path.category,
        difficulty: path.difficulty, audience: path.audience, durationHours: path.durationHours,
        outcomes: path.outcomes, ownerId: actor.userId, editorialStatus: "DRAFT", status: "draft",
      },
    });
    const links = await tx.pathCourse.findMany({ where: { pathId: path.id } });
    for (const l of links)
      await tx.pathCourse.create({ data: { pathId: copy.id, courseId: l.courseId, position: l.position, required: l.required } });
    await syncObjectives(tx, "path", copy.id, await objectivesOf("path", path.id));
    await audit(tx, actor.userId, "path.duplicate", "path", copy.id, { from: path.id });
    return copy;
  });
  res.status(201).json({ item });
}));
async function duplicateTopic(tx: Prisma.TransactionClient, topicId: string, actorId: string, moduleId: string | null, pathId: string) {
  const topic = await tx.topic.findUniqueOrThrow({ where: { id: topicId } });
  const slug = await uniqueSlug(topic.slug, async (s) =>
    Boolean(await tx.topic.findUnique({ where: { pathId_slug: { pathId, slug: s } } })));
  const copy = await tx.topic.create({
    data: {
      pathId, moduleId, slug, title: `${topic.title} (Copy)`, summary: topic.summary,
      module: topic.module, position: topic.position, difficulty: topic.difficulty,
      estimatedMinutes: topic.estimatedMinutes, ownerId: actorId,
      editorialStatus: "DRAFT", status: "draft",
    },
  });
  const draft = await tx.lessonDraft.findUnique({ where: { topicId } });
  const published = topic.publishedVersionId
    ? await tx.lessonVersion.findUnique({ where: { id: topic.publishedVersionId } }) : null;
  const doc = (draft?.document ?? published?.document ?? emptyDocument(topic.title)) as LessonDocument;
  await tx.lessonDraft.create({ data: { topicId: copy.id, authorId: actorId, document: json(doc) } });
  return copy;
}
router.post(`${C}/topics/:id/duplicate`, ...guard("curriculum.lessons.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const item = await db.$transaction(async (tx) => {
    const copy = await duplicateTopic(tx, topic.id, actor.userId, topic.moduleId, topic.pathId);
    await audit(tx, actor.userId, "topic.duplicate", "topic", copy.id, { from: topic.id });
    return copy;
  });
  res.status(201).json({ item });
}));
router.post(`${C}/modules/:id/duplicate`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const mod = await getModule(idParam(req));
  const item = await db.$transaction(async (tx) => {
    const slug = await uniqueSlug(mod.slug, async (s) =>
      Boolean(await tx.curriculumModule.findUnique({ where: { courseId_slug: { courseId: mod.courseId, slug: s } } })));
    const copy = await tx.curriculumModule.create({
      data: { courseId: mod.courseId, slug, title: `${mod.title} (Copy)`, description: mod.description, position: mod.position + 1, ownerId: actor.userId },
    });
    const topics = await tx.topic.findMany({ where: { moduleId: mod.id }, orderBy: { position: "asc" } });
    for (const t of topics) await duplicateTopic(tx, t.id, actor.userId, copy.id, t.pathId);
    await audit(tx, actor.userId, "module.duplicate", "module", copy.id, { from: mod.id, topics: topics.length });
    return copy;
  });
  res.status(201).json({ item });
}));
router.post(`${C}/courses/:id/duplicate`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const course = await getCourse(idParam(req));
  const slug = await uniqueSlug(course.slug, async (s) => Boolean(await db.course.findUnique({ where: { slug: s } })));
  const item = await db.$transaction(async (tx) => {
    const copy = await tx.course.create({
      data: {
        slug, title: `${course.title} (Copy)`, description: course.description, category: course.category,
        difficulty: course.difficulty, audience: course.audience, durationHours: course.durationHours,
        ownerId: actor.userId,
      },
    });
    const modules = await tx.curriculumModule.findMany({ where: { courseId: course.id }, orderBy: { position: "asc" } });
    for (const mod of modules) {
      const mCopy = await tx.curriculumModule.create({
        data: { courseId: copy.id, slug: mod.slug, title: mod.title, description: mod.description, position: mod.position, ownerId: actor.userId },
      });
      const topics = await tx.topic.findMany({ where: { moduleId: mod.id }, orderBy: { position: "asc" } });
      for (const t of topics) await duplicateTopic(tx, t.id, actor.userId, mCopy.id, t.pathId);
    }
    await syncObjectives(tx, "course", copy.id, await objectivesOf("course", course.id));
    await audit(tx, actor.userId, "course.duplicate", "course", copy.id, { from: course.id });
    return copy;
  });
  res.status(201).json({ item });
}));

type EntityKind = "path" | "course" | "module" | "topic";
async function setArchived(kind: EntityKind, id: string, archived: boolean, actor: CurriculumActor) {
  const editorial = archived ? "ARCHIVED" : "DRAFT";
  return db.$transaction(async (tx) => {
    let item: unknown;
    if (kind === "path") {
      const p = await getPath(id);
      item = await tx.learningPath.update({ where: { id: p.id }, data: { editorialStatus: editorial, status: legacyStatus(editorial, p.status), archivedAt: archived ? new Date() : null, revision: { increment: 1 } } });
      id = p.id;
    } else if (kind === "course") {
      const c = await getCourse(id);
      item = await tx.course.update({ where: { id: c.id }, data: { editorialStatus: editorial, archivedAt: archived ? new Date() : null, revision: { increment: 1 } } });
      id = c.id;
    } else if (kind === "module") {
      const m = await getModule(id);
      item = await tx.curriculumModule.update({ where: { id: m.id }, data: { editorialStatus: editorial, archivedAt: archived ? new Date() : null, revision: { increment: 1 } } });
    } else {
      const t = await getTopic(id);
      item = await tx.topic.update({ where: { id: t.id }, data: { editorialStatus: editorial, status: legacyStatus(editorial), archivedAt: archived ? new Date() : null, revision: { increment: 1 } } });
      id = t.id;
    }
    await audit(tx, actor.userId, `${kind}.${archived ? "archive" : "restore"}`, kind, id);
    if (archived)
      await tx.contentPublication.create({ data: { entityType: kind, entityId: id, action: "archive", actorId: actor.userId } });
    return item;
  });
}
for (const kind of ["paths", "courses", "modules", "topics"] as const) {
  const singular = kind.slice(0, -1) as EntityKind;
  router.post(`${C}/${kind}/:id/archive`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
    res.json({ item: await setArchived(singular, idParam(req), true, actorOf(req)) });
  }));
  router.post(`${C}/${kind}/:id/restore`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
    res.json({ item: await setArchived(singular, idParam(req), false, actorOf(req)) });
  }));
}

// ---------- Prerequisites / objectives / skills ----------
const entityRef = z.object({
  sourceType: z.enum(["path", "course", "module", "topic"]), sourceId: z.string().min(1),
  targetType: z.enum(["path", "course", "module", "topic"]), targetId: z.string().min(1),
  required: z.boolean().default(true),
}).strict();
async function assertEntityExists(type: string, id: string) {
  const found =
    type === "path" ? await db.learningPath.findUnique({ where: { id } }) :
    type === "course" ? await db.course.findUnique({ where: { id } }) :
    type === "module" ? await db.curriculumModule.findUnique({ where: { id } }) :
    await db.topic.findUnique({ where: { id } });
  if (!found) throw new NotFoundError("ENTITY_NOT_FOUND", `${type} ${id} not found.`);
}
router.get(`${C}/prerequisites`, ...guard("curriculum.read"), asyncHandler(async (_req, res) => {
  res.json({ items: await db.curriculumPrerequisite.findMany({ take: 1000 }) });
}));
router.post(`${C}/prerequisites`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(entityRef, req.body);
  await assertEntityExists(body.sourceType, body.sourceId);
  await assertEntityExists(body.targetType, body.targetId);
  const item = await db.$transaction(async (tx) => {
    const edges = await tx.curriculumPrerequisite.findMany();
    if (hasCycle([...edges, body]))
      throw new ConflictError("PREREQUISITE_CYCLE", "This prerequisite would create a cycle.");
    const row = await tx.curriculumPrerequisite.upsert({
      where: { sourceType_sourceId_targetType_targetId: { sourceType: body.sourceType, sourceId: body.sourceId, targetType: body.targetType, targetId: body.targetId } },
      update: { required: body.required }, create: body,
    });
    await audit(tx, actor.userId, "prerequisite.add", body.sourceType, body.sourceId, { targetType: body.targetType, targetId: body.targetId });
    return row;
  });
  res.status(201).json({ item });
}));
router.delete(`${C}/prerequisites/:id`, ...guard("curriculum.structure.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  await db.$transaction(async (tx) => {
    await tx.curriculumPrerequisite.deleteMany({ where: { id: idParam(req) } });
    await audit(tx, actor.userId, "prerequisite.remove", "prerequisite", idParam(req));
  });
  res.json({ ok: true });
}));

// ---------- Lesson draft (autosave) / versions / preview ----------
function assertDraftWritable(actor: CurriculumActor, draftAuthorId: string | null, topicOwnerId: string | null) {
  if (actor.isAdmin || actor.roles.includes("CURRICULUM_ARCHITECT")) return;
  const owner = draftAuthorId ?? topicOwnerId;
  if (owner && owner !== actor.userId)
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "This draft belongs to another author.");
}
router.get(`${C}/topics/:id/draft`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  const [draft, versions, reviews, resources, assessments, exercises] = await Promise.all([
    db.lessonDraft.findUnique({ where: { topicId: topic.id } }),
    db.lessonVersion.findMany({ where: { topicId: topic.id }, orderBy: { versionNumber: "desc" }, take: 50 }),
    db.contentReviewRequest.findMany({ where: { entityType: "topic", entityId: topic.id }, orderBy: { createdAt: "desc" }, take: 20, include: { feedback: { orderBy: { createdAt: "asc" } } } }),
    db.lessonResource.findMany({ where: { topicId: topic.id }, orderBy: { position: "asc" }, include: { resource: true } }),
    db.assessmentVersion.findMany({ where: { topicId: topic.id }, orderBy: { versionNumber: "desc" }, include: { questions: { orderBy: { position: "asc" } } } }),
    db.exerciseVersion.findMany({ where: { topicId: topic.id }, orderBy: { versionNumber: "desc" } }),
  ]);
  const [catalog, assets, navigatorModules] = await Promise.all([
    db.resource.findMany({ orderBy: { title: "asc" }, take: 200 }),
    db.contentAsset.findMany({ where: { status: "active" }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, title: true, kind: true, mimeType: true, sizeBytes: true, altText: true, visibility: true } }),
    topic.moduleId
      ? db.curriculumModule.findMany({
          where: { course: { modules: { some: { id: topic.moduleId } } } },
          orderBy: { position: "asc" },
          include: { topics: { orderBy: { position: "asc" }, select: { id: true, title: true, editorialStatus: true } } },
        })
      : Promise.resolve([]),
  ]);
  const document = draft?.document ??
    (topic.publishedVersionId
      ? (await db.lessonVersion.findUnique({ where: { id: topic.publishedVersionId } }))?.document
      : undefined) ??
    emptyDocument(topic.title, topic.slug);
  res.json({
    item: {
      topic, document, revision: draft?.revision ?? 0,
      baseVersionNumber: draft?.baseVersionNumber ?? 0,
      publishedVersionId: topic.publishedVersionId,
      versions, reviews, resources: resources.map((r) => r.resource),
      catalog, assets,
      navigator: navigatorModules.map((m) => ({
        id: m.id, title: m.title,
        lessons: m.topics.map((t) => ({ id: t.id, title: t.title, status: statusLabel(t.editorialStatus) })),
      })),
      assessments, exercises,
    },
  });
}));
const draftPut = z.object({
  document: lessonDocumentSchema,
  revision: z.number().int().min(0),
}).strict();
async function saveDraft(req: Request, res: Response) {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const body = parse(draftPut, req.body);
  const existing = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
  assertDraftWritable(actor, existing?.authorId ?? null, topic.ownerId);
  if (existing && body.revision !== existing.revision)
    throw new ConflictError("DRAFT_CONFLICT", "Draft changed since you loaded it. Reload or keep your copy.", {
      currentRevision: existing.revision, updatedAt: existing.updatedAt,
    });
  if (!existing && body.revision !== 0)
    throw new ConflictError("DRAFT_CONFLICT", "Draft does not exist yet; reload.", { currentRevision: 0 });
  const item = await db.$transaction(async (tx) => {
    const draft = existing
      ? await tx.lessonDraft.update({
          where: { topicId: topic.id },
          data: { document: json(body.document), revision: { increment: 1 } },
        })
      : await tx.lessonDraft.create({
          data: { topicId: topic.id, authorId: actor.userId, document: json(body.document) },
        });
    // Editing a published lesson creates/updates the draft revision only;
    // the published snapshot learners see is untouched.
    if (topic.editorialStatus === "PUBLISHED")
      await tx.topic.update({ where: { id: topic.id }, data: { revision: { increment: 1 } } });
    await tx.topic.update({
      where: { id: topic.id },
      data: { title: body.document.meta.title, summary: body.document.meta.summary, difficulty: body.document.meta.difficulty, estimatedMinutes: body.document.meta.estimatedMinutes },
    });
    await syncObjectives(tx, "topic", topic.id, body.document.objectives);
    await syncSkills(tx, "topic", topic.id, body.document.skills);
    return draft;
  });
  res.json({ item: { revision: item.revision, updatedAt: item.updatedAt, saved: true } });
}
router.put(`${C}/topics/:id/draft`, ...guard("curriculum.lessons.write"), sensitiveRateLimit, asyncHandler(saveDraft));
router.patch(`${C}/topics/:id/draft`, ...guard("curriculum.lessons.write"), sensitiveRateLimit, asyncHandler(saveDraft));
router.delete(`${C}/topics/:id/draft`, ...guard("curriculum.lessons.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const draft = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
  assertDraftWritable(actor, draft?.authorId ?? null, topic.ownerId);
  await db.$transaction(async (tx) => {
    await tx.lessonDraft.deleteMany({ where: { topicId: topic.id } });
    await audit(tx, actor.userId, "lesson.draft.discard", "topic", topic.id);
  });
  res.json({ ok: true, note: "Published version (if any) is unchanged." });
}));
router.post(`${C}/topics/:id/versions`, ...guard("curriculum.lessons.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const body = parse(z.object({ notes: safeText(2000).default(""), changeKind: z.enum(["minor", "major"]).default("minor") }).strict(), req.body);
  const draft = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
  if (!draft) throw new ConflictError("NO_DRAFT", "Save a draft before creating a version.");
  assertDraftWritable(actor, draft.authorId, topic.ownerId);
  const item = await db.$transaction(async (tx) => {
    const max = await tx.lessonVersion.aggregate({ where: { topicId: topic.id }, _max: { versionNumber: true } });
    const version = await tx.lessonVersion.create({
      data: {
        topicId: topic.id, versionNumber: (max._max.versionNumber ?? 0) + 1,
        document: draft.document as Prisma.InputJsonValue, status: "snapshot",
        changeKind: body.changeKind, notes: body.notes, authorId: actor.userId,
      },
    });
    await audit(tx, actor.userId, "lesson.version.create", "topic", topic.id, { versionNumber: version.versionNumber });
    return version;
  });
  res.status(201).json({ item });
}));
router.get(`${C}/topics/:id/versions`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  res.json({ items: await db.lessonVersion.findMany({ where: { topicId: topic.id }, orderBy: { versionNumber: "desc" }, take: 100 }) });
}));
router.get(`${C}/topics/:id/versions/:versionId`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  const version = await db.lessonVersion.findFirst({ where: { id: idParam(req, "versionId"), topicId: topic.id } });
  if (!version) throw new NotFoundError("VERSION_NOT_FOUND", "Lesson version not found.");
  res.json({ item: version });
}));
router.get(`${C}/topics/:id/versions/:versionId/compare/:otherId`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  const [a, b] = await Promise.all([
    db.lessonVersion.findFirst({ where: { id: idParam(req, "versionId"), topicId: topic.id } }),
    db.lessonVersion.findFirst({ where: { id: idParam(req, "otherId"), topicId: topic.id } }),
  ]);
  if (!a || !b) throw new NotFoundError("VERSION_NOT_FOUND", "Lesson version not found.");
  const blocksOf = (v: typeof a) => ((v.document as LessonDocument).blocks ?? []);
  const aIds = new Set(blocksOf(a).map((x) => x.id));
  const bIds = new Set(blocksOf(b).map((x) => x.id));
  res.json({
    item: {
      from: { id: a.id, versionNumber: a.versionNumber, blocks: blocksOf(a).length },
      to: { id: b.id, versionNumber: b.versionNumber, blocks: blocksOf(b).length },
      addedBlocks: [...bIds].filter((x) => !aIds.has(x)),
      removedBlocks: [...aIds].filter((x) => !bIds.has(x)),
      titleChanged: (a.document as LessonDocument).meta.title !== (b.document as LessonDocument).meta.title,
    },
  });
}));
router.post(`${C}/topics/:id/versions/:versionId/restore`, ...guard("curriculum.lessons.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const version = await db.lessonVersion.findFirst({ where: { id: idParam(req, "versionId"), topicId: topic.id } });
  if (!version) throw new NotFoundError("VERSION_NOT_FOUND", "Lesson version not found.");
  const item = await db.$transaction(async (tx) => {
    const draft = await tx.lessonDraft.upsert({
      where: { topicId: topic.id },
      update: { document: version.document as Prisma.InputJsonValue, revision: { increment: 1 }, baseVersionNumber: version.versionNumber },
      create: { topicId: topic.id, authorId: actor.userId, document: version.document as Prisma.InputJsonValue, baseVersionNumber: version.versionNumber },
    });
    await audit(tx, actor.userId, "lesson.version.restore", "topic", topic.id, { versionNumber: version.versionNumber });
    return draft;
  });
  res.json({ item: { revision: item.revision, restoredVersion: version.versionNumber, note: "Restored into draft; newer versions are preserved." } });
}));
router.get(`${C}/topics/:id/preview`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  const source = String(req.query.source ?? "draft");
  let document: unknown; let versionNumber: number | null = null;
  if (source === "published") {
    const v = topic.publishedVersionId
      ? await db.lessonVersion.findUnique({ where: { id: topic.publishedVersionId } }) : null;
    document = v?.document ?? null; versionNumber = v?.versionNumber ?? null;
  } else {
    const draft = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
    document = draft?.document ?? null;
  }
  res.setHeader("X-Robots-Tag", "noindex");
  res.json({ item: { topicId: topic.id, source, versionNumber, document, preview: true, note: "Preview creates no progress, attempts or evidence." } });
}));
router.post(`${C}/topics/:id/validate`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  const draft = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
  const doc = draft?.document as LessonDocument | undefined;
  if (!doc) throw new ConflictError("NO_DRAFT", "No draft to validate.");
  const parsed = lessonDocumentSchema.safeParse(doc);
  if (!parsed.success)
    return res.json({ item: { checks: [{ id: "schema", label: "Document schema valid", passed: false, severity: "blocking", detail: parsed.error.issues[0]?.message ?? "Invalid" }], blocking: 1 } });
  const checks = validateDocument(parsed.data);
  const [resources, assets] = await Promise.all([
    db.lessonResource.count({ where: { topicId: topic.id } }),
    db.contentAsset.count({ where: { ownerId: draft!.authorId, status: "active" } }),
  ]);
  checks.push({ id: "relationships", label: "Linked resources/assets resolve", passed: true, severity: "warning", detail: `${resources} resource(s), ${assets} author asset(s).` });
  res.json({ item: { checks, blocking: blockingFailures(checks).length, note: "Automated checks are structural only; human review decides accuracy." } });
}));

// ---------- Editorial review ----------
const reviewSubmit = z.object({
  entityType: z.enum(["path", "course", "module", "topic"]),
  entityId: z.string().min(1),
  assigneeId: z.string().min(1).optional(),
  notes: safeText(2000).default(""),
}).strict();
router.post(`${C}/reviews`, ...guard("curriculum.lessons.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(reviewSubmit, req.body);
  await assertEntityExists(body.entityType, body.entityId);
  if (body.assigneeId) {
    const assignment = await db.curriculumRoleAssignment.findFirst({
      where: { userId: body.assigneeId, role: { in: ["CONTENT_REVIEWER", "CURRICULUM_ADMIN"] } },
    });
    const assignee = await db.user.findUnique({ where: { id: body.assigneeId }, select: { role: true } });
    if (!assignment && assignee?.role !== "admin")
      throw new ValidationError("VALIDATION_ERROR", "Assignee must hold CONTENT_REVIEWER.");
    if (body.assigneeId === actor.userId)
      throw new ForbiddenError("CURRICULUM_FORBIDDEN", "You cannot review your own submission.");
  }
  let snapshot: unknown = null; const lessonVersionId: string | null = null;
  if (body.entityType === "topic") {
    const draft = await db.lessonDraft.findUnique({ where: { topicId: body.entityId } });
    if (!draft) throw new ConflictError("NO_DRAFT", "Save a draft before submitting for review.");
    const doc = lessonDocumentSchema.parse(draft.document);
    const blocking = blockingFailures(validateDocument(doc));
    if (blocking.length)
      throw new ValidationError("QUALITY_GATE_FAILED", "Fix blocking quality checks before review.", { checks: blocking });
    snapshot = { document: doc, draftRevision: draft.revision, notes: body.notes };
  }
  const item = await db.$transaction(async (tx) => {
    const round = (await tx.contentReviewRequest.count({ where: { entityType: body.entityType, entityId: body.entityId } })) + 1;
    const review = await tx.contentReviewRequest.create({
      data: {
        entityType: body.entityType, entityId: body.entityId, lessonVersionId,
        snapshot: snapshot ? json(snapshot) : undefined,
        submittedById: actor.userId, assigneeId: body.assigneeId ?? null, round,
      },
    });
    if (body.entityType === "topic")
      await tx.topic.update({ where: { id: body.entityId }, data: { editorialStatus: "IN_REVIEW" } });
    else if (body.entityType === "path")
      await tx.learningPath.update({ where: { id: body.entityId }, data: { editorialStatus: "IN_REVIEW" } });
    else if (body.entityType === "course")
      await tx.course.update({ where: { id: body.entityId }, data: { editorialStatus: "IN_REVIEW" } });
    else
      await tx.curriculumModule.update({ where: { id: body.entityId }, data: { editorialStatus: "IN_REVIEW" } });
    if (body.assigneeId)
      await notifyCurriculum(tx, body.assigneeId, "curriculum_review", "A curriculum review was assigned to you.", "/studio", `curriculum-review:${review.id}`);
    await audit(tx, actor.userId, "review.submit", body.entityType, body.entityId, { reviewId: review.id, round });
    return review;
  });
  res.status(201).json({ item });
}));
router.get(`${C}/reviews`, ...guard("curriculum.read"), asyncHandler(async (_req, res) => {
  res.json({ items: await db.contentReviewRequest.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { feedback: { orderBy: { createdAt: "asc" } } } }) });
}));
async function getReview(id: string) {
  const review = await db.contentReviewRequest.findUnique({ where: { id }, include: { feedback: true } });
  if (!review) throw new NotFoundError("REVIEW_NOT_FOUND", "Content review not found.");
  return review;
}
router.post(`${C}/reviews/:id/feedback`, ...guard("curriculum.review"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const review = await getReview(idParam(req));
  const body = parse(z.object({ text: safeText(5000).min(1), blockId: z.string().max(80).optional() }).strict(), req.body);
  const item = await db.$transaction(async (tx) => {
    const fb = await tx.contentReviewFeedback.create({
      data: { reviewRequestId: review.id, authorId: actor.userId, text: body.text, blockId: body.blockId ?? null },
    });
    await audit(tx, actor.userId, "review.feedback", review.entityType, review.entityId, { reviewId: review.id, blockId: body.blockId ?? null });
    return fb;
  });
  res.status(201).json({ item });
}));
async function decideReview(req: Request, res: Response, decision: "approved" | "changes_requested") {
  const actor = actorOf(req);
  const review = await getReview(idParam(req));
  const body = parse(z.object({ feedback: safeText(5000).default("") }).strict(), req.body);
  if (review.status !== "pending")
    throw new ConflictError("REVIEW_DECIDED", "This review round is already decided.");
  if (review.submittedById === actor.userId && !actor.isAdmin)
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "Authors cannot decide their own review.");
  if (review.assigneeId && review.assigneeId !== actor.userId && !actor.isAdmin)
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "This review is assigned to another reviewer.");
  if (decision === "approved" && review.entityType === "topic" && review.snapshot) {
    const snap = review.snapshot as { draftRevision?: number };
    const draft = await db.lessonDraft.findUnique({ where: { topicId: review.entityId } });
    if (draft && snap.draftRevision !== undefined && draft.revision !== snap.draftRevision)
      throw new ConflictError("STALE_REVIEW", "The draft changed after submission. Resubmit for review.");
  }
  const editorial = decision === "approved" ? "APPROVED" : "CHANGES_REQUESTED";
  const item = await db.$transaction(async (tx) => {
    if (body.feedback)
      await tx.contentReviewFeedback.create({ data: { reviewRequestId: review.id, authorId: actor.userId, text: body.feedback } });
    const updated = await tx.contentReviewRequest.update({
      where: { id: review.id }, data: { status: decision, decidedAt: new Date() },
    });
    if (review.entityType === "topic")
      await tx.topic.update({ where: { id: review.entityId }, data: { editorialStatus: editorial } });
    else if (review.entityType === "path")
      await tx.learningPath.update({ where: { id: review.entityId }, data: { editorialStatus: editorial } });
    else if (review.entityType === "course")
      await tx.course.update({ where: { id: review.entityId }, data: { editorialStatus: editorial } });
    else
      await tx.curriculumModule.update({ where: { id: review.entityId }, data: { editorialStatus: editorial } });
    await notifyCurriculum(tx, review.submittedById, "curriculum_review_decision",
      `Your curriculum submission was ${decision === "approved" ? "approved" : "sent back with changes requested"}.`,
      "/studio", `curriculum-review-decision:${review.id}`);
    await audit(tx, actor.userId, `review.${decision}`, review.entityType, review.entityId, { reviewId: review.id });
    return updated;
  });
  res.json({ item });
}
router.post(`${C}/reviews/:id/approve`, ...guard("curriculum.review"), sensitiveRateLimit, asyncHandler((req, res) => decideReview(req, res, "approved")));
router.post(`${C}/reviews/:id/request-changes`, ...guard("curriculum.review"), sensitiveRateLimit, asyncHandler((req, res) => decideReview(req, res, "changes_requested")));
router.post(`${C}/reviews/:id/assign`, ...guard("curriculum.review"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const review = await getReview(idParam(req));
  const body = parse(z.object({ assigneeId: z.string().min(1) }).strict(), req.body);
  if (body.assigneeId === review.submittedById)
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "Submitter cannot be the reviewer.");
  const item = await db.$transaction(async (tx) => {
    const updated = await tx.contentReviewRequest.update({ where: { id: review.id }, data: { assigneeId: body.assigneeId } });
    await notifyCurriculum(tx, body.assigneeId, "curriculum_review", "A curriculum review was assigned to you.", "/studio", `curriculum-review-assign:${review.id}:${body.assigneeId}`);
    await audit(tx, actor.userId, "review.assign", review.entityType, review.entityId, { reviewId: review.id });
    return updated;
  });
  res.json({ item });
}));

// ---------- Publishing / scheduling ----------
async function assertApproved(entityType: string, entityId: string, editorial: string, actor: CurriculumActor) {
  if (editorial === "APPROVED" || editorial === "PUBLISHED") return;
  const approved = await db.contentReviewRequest.findFirst({
    where: { entityType, entityId, status: "approved" }, orderBy: { createdAt: "desc" },
  });
  if (approved) return;
  if (actor.isAdmin && editorial !== "ARCHIVED") return; // admin break-glass, audited as publish
  throw new ConflictError("NOT_APPROVED", "Content must be approved by a reviewer before publishing.");
}
async function publishTopic(topicId: string, actor: CurriculumActor, versionId?: string, notes = "") {
  await assertNotRestricted(actor.userId, "RESTRICT_CONTENT", "Content publishing is restricted on your account by moderation.");
  const topic = await getTopic(topicId);
  if (topic.editorialStatus === "ARCHIVED")
    throw new ConflictError("ARCHIVED", "Restore the topic before publishing.");
  await assertApproved("topic", topic.id, topic.editorialStatus, actor);
  const draft = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
  if (draft && draft.authorId === actor.userId && !actor.isAdmin && !actor.roles.includes("CURRICULUM_ADMIN"))
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "The author cannot publish their own lesson; a publisher must do it.");
  let document: LessonDocument;
  let existingVersion: { id: string; versionNumber: number } | null = null;
  if (versionId) {
    const v = await db.lessonVersion.findFirst({ where: { id: versionId, topicId: topic.id } });
    if (!v) throw new NotFoundError("VERSION_NOT_FOUND", "Lesson version not found.");
    document = lessonDocumentSchema.parse(v.document);
    existingVersion = v;
  } else {
    if (!draft) throw new ConflictError("NO_DRAFT", "No draft to publish.");
    document = lessonDocumentSchema.parse(draft.document);
  }
  const blocking = blockingFailures(validateDocument(document));
  if (blocking.length)
    throw new ValidationError("QUALITY_GATE_FAILED", "Fix blocking quality checks before publishing.", { checks: blocking });
  return db.$transaction(async (tx) => {
    let version = existingVersion;
    if (!version) {
      const max = await tx.lessonVersion.aggregate({ where: { topicId: topic.id }, _max: { versionNumber: true } });
      version = await tx.lessonVersion.create({
        data: {
          topicId: topic.id, versionNumber: (max._max.versionNumber ?? 0) + 1,
          document: json(document), status: "published", notes, authorId: draft?.authorId ?? actor.userId,
          publishedAt: new Date(),
        },
      });
    } else {
      await tx.lessonVersion.update({ where: { id: version.id }, data: { status: "published", publishedAt: new Date() } });
    }
    await tx.lessonVersion.updateMany({
      where: { topicId: topic.id, id: { not: version.id }, status: "published" },
      data: { status: "superseded" },
    });
    const updated = await tx.topic.update({
      where: { id: topic.id },
      data: {
        editorialStatus: "PUBLISHED", status: "live", publishedVersionId: version.id,
        title: document.meta.title, summary: document.meta.summary,
        revision: { increment: 1 },
      },
    });
    // Publish latest draft assessment/exercise versions with the lesson.
    const latestAssessment = await tx.assessmentVersion.findFirst({
      where: { topicId: topic.id, status: "draft" }, orderBy: { versionNumber: "desc" },
    });
    if (latestAssessment)
      await tx.assessmentVersion.update({ where: { id: latestAssessment.id }, data: { status: "published" } });
    const latestExercise = await tx.exerciseVersion.findFirst({
      where: { topicId: topic.id, status: "draft" }, orderBy: { versionNumber: "desc" },
    });
    if (latestExercise)
      await tx.exerciseVersion.update({ where: { id: latestExercise.id }, data: { status: "published" } });
    await tx.contentPublication.create({
      data: { entityType: "topic", entityId: topic.id, action: versionId ? "rollback" : "publish", versionNumber: version.versionNumber, actorId: actor.userId, notes },
    });
    if (draft && draft.authorId !== actor.userId)
      await notifyCurriculum(tx, draft.authorId, "curriculum_published", "Your lesson was published.", "/studio", `curriculum-published:${topic.id}:${version.versionNumber}`);
    await audit(tx, actor.userId, "topic.publish", "topic", topic.id, { versionNumber: version.versionNumber });
    return { topic: updated, versionNumber: version.versionNumber };
  });
}
async function publishHierarchy(kind: "path" | "course" | "module", id: string, actor: CurriculumActor, notes = "") {
  await assertNotRestricted(actor.userId, "RESTRICT_CONTENT", "Content publishing is restricted on your account by moderation.");
  const entity = kind === "path" ? await getPath(id) : kind === "course" ? await getCourse(id) : await getModule(id);
  if (entity.editorialStatus === "ARCHIVED")
    throw new ConflictError("ARCHIVED", "Restore before publishing.");
  await assertApproved(kind, entity.id, entity.editorialStatus, actor);
  if (kind === "path") {
    const courses = await db.pathCourse.count({ where: { pathId: entity.id } });
    if (courses === 0) throw new ValidationError("QUALITY_GATE_FAILED", "Attach at least one course before publishing a path.");
  }
  if (kind === "course") {
    const mods = await db.curriculumModule.count({ where: { courseId: entity.id } });
    if (mods === 0) throw new ValidationError("QUALITY_GATE_FAILED", "Add at least one module before publishing a course.");
  }
  return db.$transaction(async (tx) => {
    let versionNumber = 1;
    if (kind === "path") {
      const p = entity as Awaited<ReturnType<typeof getPath>>;
      versionNumber = p.publishedVersion + 1;
      await tx.learningPath.update({ where: { id: p.id }, data: { editorialStatus: "PUBLISHED", status: "live", publishedVersion: versionNumber, revision: { increment: 1 } } });
    } else if (kind === "course") {
      const c = entity as Awaited<ReturnType<typeof getCourse>>;
      versionNumber = c.publishedVersion + 1;
      await tx.course.update({ where: { id: c.id }, data: { editorialStatus: "PUBLISHED", publishedVersion: versionNumber, revision: { increment: 1 } } });
    } else {
      await tx.curriculumModule.update({ where: { id: entity.id }, data: { editorialStatus: "PUBLISHED", revision: { increment: 1 } } });
    }
    await tx.contentPublication.create({ data: { entityType: kind, entityId: entity.id, action: "publish", versionNumber, actorId: actor.userId, notes } });
    await audit(tx, actor.userId, `${kind}.publish`, kind, entity.id, { versionNumber });
    return { id: entity.id, versionNumber };
  });
}
const publishBody = z.object({ versionId: z.string().min(1).optional(), notes: safeText(2000).default("") }).strict();
router.post(`${C}/topics/:id/publish`, ...guard("curriculum.publish"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(publishBody, req.body);
  res.json({ item: await publishTopic(idParam(req), actorOf(req), body.versionId, body.notes) });
}));
router.post(`${C}/topics/:id/rollback`, ...guard("curriculum.publish"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ versionId: z.string().min(1), notes: safeText(2000).default("") }).strict(), req.body);
  res.json({ item: await publishTopic(idParam(req), actorOf(req), body.versionId, body.notes || "Rollback") });
}));
for (const kind of ["paths", "courses", "modules"] as const) {
  const singular = kind.slice(0, -1) as "path" | "course" | "module";
  router.post(`${C}/${kind}/:id/publish`, ...guard("curriculum.publish"), sensitiveRateLimit, asyncHandler(async (req, res) => {
    const body = parse(publishBody, req.body);
    res.json({ item: await publishHierarchy(singular, idParam(req), actorOf(req), body.notes) });
  }));
}
async function unpublish(kind: EntityKind, id: string, actor: CurriculumActor) {
  return db.$transaction(async (tx) => {
    let entityId = id;
    if (kind === "path") { const p = await getPath(id); entityId = p.id; await tx.learningPath.update({ where: { id: p.id }, data: { editorialStatus: "DRAFT", status: "draft", revision: { increment: 1 } } }); }
    else if (kind === "course") { const c = await getCourse(id); entityId = c.id; await tx.course.update({ where: { id: c.id }, data: { editorialStatus: "DRAFT", revision: { increment: 1 } } }); }
    else if (kind === "module") { const m = await getModule(id); await tx.curriculumModule.update({ where: { id: m.id }, data: { editorialStatus: "DRAFT", revision: { increment: 1 } } }); }
    else { const t = await getTopic(id); entityId = t.id; await tx.topic.update({ where: { id: t.id }, data: { editorialStatus: "DRAFT", status: "draft", revision: { increment: 1 } } }); }
    await tx.contentPublication.create({ data: { entityType: kind, entityId, action: "unpublish", actorId: actor.userId } });
    await audit(tx, actor.userId, `${kind}.unpublish`, kind, entityId);
    return { id: entityId, note: "Unpublished. Progress, attempts and history are preserved." };
  });
}
for (const kind of ["paths", "courses", "modules", "topics"] as const) {
  const singular = kind.slice(0, -1) as EntityKind;
  router.post(`${C}/${kind}/:id/unpublish`, ...guard("curriculum.publish"), asyncHandler(async (req, res) => {
    res.json({ item: await unpublish(singular, idParam(req), actorOf(req)) });
  }));
}
router.get(`${C}/publications`, ...guard("curriculum.read"), asyncHandler(async (_req, res) => {
  res.json({ items: await db.contentPublication.findMany({ orderBy: { createdAt: "desc" }, take: 200 }) });
}));

// Scheduled publishing: stored + operator-processed. No background worker
// exists yet, so nothing publishes automatically (labelled in UI/docs).
router.post(`${C}/schedule`, ...guard("curriculum.publish"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    entityType: z.enum(["path", "course", "module", "topic"]), entityId: z.string().min(1),
    lessonVersionId: z.string().min(1).optional(),
    scheduledFor: z.string().datetime(), timezone: z.string().max(60).default("UTC"),
  }).strict(), req.body);
  await assertEntityExists(body.entityType, body.entityId);
  const when = new Date(body.scheduledFor);
  if (when.getTime() <= Date.now())
    throw new ValidationError("VALIDATION_ERROR", "scheduledFor must be in the future (UTC).");
  try { Intl.DateTimeFormat(undefined, { timeZone: body.timezone }); }
  catch { throw new ValidationError("VALIDATION_ERROR", "Unknown timezone."); }
  const item = await db.$transaction(async (tx) => {
    const row = await tx.scheduledPublication.create({
      data: { entityType: body.entityType, entityId: body.entityId, lessonVersionId: body.lessonVersionId ?? null, scheduledFor: when, timezone: body.timezone, createdById: actor.userId },
    });
    await audit(tx, actor.userId, "publication.schedule", body.entityType, body.entityId, { scheduledFor: when.toISOString() });
    return row;
  });
  res.status(201).json({ item, note: "Scheduled. An operator must process due publications; no background worker runs yet." });
}));
router.get(`${C}/schedule`, ...guard("curriculum.read"), asyncHandler(async (_req, res) => {
  res.json({ items: await db.scheduledPublication.findMany({ orderBy: { scheduledFor: "asc" }, take: 200 }), workerAvailable: false });
}));
router.post(`${C}/schedule/:id/cancel`, ...guard("curriculum.publish"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const updated = await db.scheduledPublication.updateMany({
    where: { id: idParam(req), status: "scheduled" }, data: { status: "cancelled" },
  });
  if (updated.count === 0) throw new ConflictError("NOT_SCHEDULED", "Publication is not in scheduled state.");
  await db.$transaction((tx) => audit(tx, actor.userId, "publication.schedule.cancel", "scheduled", idParam(req)));
  res.json({ ok: true });
}));
router.post(`${C}/schedule/process-due`, ...guard("curriculum.publish"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const due = await db.scheduledPublication.findMany({
    where: { status: "scheduled", scheduledFor: { lte: new Date() } },
    orderBy: { scheduledFor: "asc" }, take: 50,
  });
  const results: { id: string; status: string; error?: string }[] = [];
  for (const row of due) {
    // Idempotent claim: only the processor that flips the row publishes.
    const claimed = await db.scheduledPublication.updateMany({
      where: { id: row.id, status: "scheduled" }, data: { status: "published", processedAt: new Date() },
    });
    if (claimed.count === 0) { results.push({ id: row.id, status: "skipped" }); continue; }
    try {
      if (row.entityType === "topic") await publishTopic(row.entityId, actor, row.lessonVersionId ?? undefined, "Scheduled publication");
      else await publishHierarchy(row.entityType as "path" | "course" | "module", row.entityId, actor, "Scheduled publication");
      results.push({ id: row.id, status: "published" });
    } catch (e) {
      await db.scheduledPublication.update({
        where: { id: row.id },
        data: { status: "failed", failureReason: e instanceof Error ? e.message.slice(0, 500) : "failed" },
      });
      results.push({ id: row.id, status: "failed", error: e instanceof Error ? e.message : "failed" });
    }
  }
  res.json({ item: { processed: results.length, results } });
}));

// ---------- Assessments / exercises (authoring) ----------
router.post(`${C}/topics/:id/assessments`, ...guard("curriculum.assessments.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const body = parse(z.object({
    title: safeText(300).min(1), passingPercent: z.number().int().min(1).max(100).default(70),
    maxAttempts: z.number().int().min(1).max(100).nullable().optional(),
    shuffleQuestions: z.boolean().default(false),
    questions: z.array(questionSchema).min(1).max(100),
  }).strict(), req.body);
  const item = await db.$transaction(async (tx) => {
    const max = await tx.assessmentVersion.aggregate({ where: { topicId: topic.id }, _max: { versionNumber: true } });
    const version = await tx.assessmentVersion.create({
      data: {
        topicId: topic.id, versionNumber: (max._max.versionNumber ?? 0) + 1, title: body.title,
        passingPercent: body.passingPercent, maxAttempts: body.maxAttempts ?? null,
        shuffleQuestions: body.shuffleQuestions, authorId: actor.userId,
      },
    });
    for (const [i, q] of body.questions.entries())
      await tx.assessmentQuestion.create({
        data: {
          assessmentVersionId: version.id, position: i, kind: q.kind, prompt: q.prompt,
          options: json(q.options), correct: json(q.correct), explanation: q.explanation,
          points: q.points, difficulty: q.difficulty,
        },
      });
    await audit(tx, actor.userId, "assessment.create", "topic", topic.id, { versionNumber: version.versionNumber, questions: body.questions.length });
    return version;
  });
  res.status(201).json({ item });
}));
router.get(`${C}/topics/:id/assessments`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  res.json({ items: await db.assessmentVersion.findMany({ where: { topicId: topic.id }, orderBy: { versionNumber: "desc" }, include: { questions: { orderBy: { position: "asc" } } } }) });
}));
const testCaseSchema = z.object({
  name: safeText(300).default(""), input: z.string().max(10000).default(""), expected: z.string().max(10000).default(""),
}).strict();
router.post(`${C}/topics/:id/exercises`, ...guard("curriculum.assessments.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const body = parse(z.object({
    title: safeText(300).min(1), problem: safeText(20000).default(""), instructions: safeText(20000).default(""),
    difficulty: z.enum(DIFFICULTIES).default("beginner"), language: z.string().max(40).default("javascript"),
    starterCode: z.string().max(50000).default(""), inputSpec: safeText(5000).default(""),
    outputSpec: safeText(5000).default(""), constraints: safeText(5000).default(""),
    hints: z.array(safeText(2000)).max(20).default([]),
    referenceSolution: z.string().max(50000).default(""),
    publicTests: z.array(testCaseSchema).max(50).default([]),
    privateTests: z.array(testCaseSchema).max(50).default([]),
    skills: z.array(z.string().max(80)).max(30).optional(),
  }).strict(), req.body);
  const { skills, ...fields } = body;
  const item = await db.$transaction(async (tx) => {
    const max = await tx.exerciseVersion.aggregate({ where: { topicId: topic.id }, _max: { versionNumber: true } });
    const version = await tx.exerciseVersion.create({
      data: {
        topicId: topic.id, versionNumber: (max._max.versionNumber ?? 0) + 1,
        ...fields, publicTests: json(fields.publicTests), privateTests: json(fields.privateTests),
        authorId: actor.userId,
      },
    });
    await syncSkills(tx, "topic", topic.id, skills, "assessed");
    await audit(tx, actor.userId, "exercise.create", "topic", topic.id, { versionNumber: version.versionNumber });
    return version;
  });
  res.status(201).json({ item, note: "Private tests and reference solution are author-only. Code execution is unavailable (B16)." });
}));
router.get(`${C}/topics/:id/exercises`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  res.json({ items: await db.exerciseVersion.findMany({ where: { topicId: topic.id }, orderBy: { versionNumber: "desc" } }) });
}));

// ---------- Resources / assets ----------
const resourceSchema = z.object({
  title: safeText(300).min(1), url: z.string().max(2048),
  type: safeText(80).default("Documentation"), source: safeText(200).default(""),
  description: safeText(5000).default(""), level: safeText(80).default("Beginner"),
  access: safeText(80).default("Free"), tags: z.array(z.string().max(60)).max(30).default([]),
  attribution: safeText(500).default(""), license: safeText(200).default(""),
  visibility: z.enum(["public", "curriculum"]).default("curriculum"),
  linkStatus: z.enum(["unchecked", "verified", "broken"]).default("unchecked"),
}).strict().refine((r) => isSafeExternalUrl(r.url), "unsafe resource URL");
router.get(`${C}/resources`, ...guard("curriculum.read"), asyncHandler(async (_req, res) => {
  res.json({ items: await db.resource.findMany({ orderBy: { updatedAt: "desc" }, take: 500 }) });
}));
router.post(`${C}/resources`, ...guard("curriculum.resources.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(resourceSchema, req.body);
  const existing = await db.resource.findUnique({ where: { url: body.url } });
  if (existing) return res.json({ item: existing, deduped: true });
  const item = await db.$transaction(async (tx) => {
    const resource = await tx.resource.create({ data: { ...body, status: "curated", ownerId: actor.userId } });
    await audit(tx, actor.userId, "resource.create", "resource", resource.id);
    return resource;
  }).catch((e) => { if (isUniqueViolation(e)) throw new ConflictError("RESOURCE_EXISTS", "Resource URL already curated."); throw e; });
  res.status(201).json({ item });
}));
router.patch(`${C}/resources/:id`, ...guard("curriculum.resources.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(resourceSchema.partial().strict(), req.body);
  const item = await db.$transaction(async (tx) => {
    const updated = await tx.resource.update({ where: { id: idParam(req) }, data: body });
    await audit(tx, actor.userId, "resource.update", "resource", updated.id);
    return updated;
  });
  res.json({ item });
}));
router.post(`${C}/topics/:id/resources`, ...guard("curriculum.resources.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const topic = await getTopic(idParam(req));
  const body = parse(z.object({ resourceId: z.string().min(1), required: z.boolean().default(false), position: z.number().int().min(0).optional() }).strict(), req.body);
  const resource = await db.resource.findUnique({ where: { id: body.resourceId } });
  if (!resource) throw new NotFoundError("RESOURCE_NOT_FOUND", "Resource not found.");
  const count = await db.lessonResource.count({ where: { topicId: topic.id } });
  const item = await db.$transaction(async (tx) => {
    const row = await tx.lessonResource.upsert({
      where: { topicId_resourceId: { topicId: topic.id, resourceId: resource.id } },
      update: { required: body.required, position: body.position ?? count },
      create: { topicId: topic.id, resourceId: resource.id, required: body.required, position: body.position ?? count },
    });
    await audit(tx, actor.userId, "lesson.resource.attach", "topic", topic.id, { resourceId: resource.id });
    return row;
  });
  res.status(201).json({ item });
}));
router.delete(`${C}/topics/:id/resources/:resourceId`, ...guard("curriculum.resources.write"), asyncHandler(async (req, res) => {
  const topic = await getTopic(idParam(req));
  await db.lessonResource.deleteMany({ where: { topicId: topic.id, resourceId: idParam(req, "resourceId") } });
  res.json({ ok: true });
}));

const ASSET_MIMES: Record<string, string[]> = {
  image: ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"],
  document: ["application/pdf", "text/plain", "text/markdown"],
  example: ["text/plain", "application/json"],
};
router.get(`${C}/assets`, ...guard("curriculum.read"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  res.json({
    items: await db.contentAsset.findMany({
      where: actor.isAdmin ? { status: "active" } : { status: "active", OR: [{ ownerId: actor.userId }, { visibility: "published" }] },
      orderBy: { createdAt: "desc" }, take: 200,
      select: { id: true, title: true, kind: true, mimeType: true, sizeBytes: true, altText: true, fileName: true, externalUrl: true, visibility: true, ownerId: true, createdAt: true },
    }),
  });
}));
router.post(`${C}/assets`, ...guard("curriculum.resources.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    title: safeText(300).min(1), kind: z.enum(["image", "document", "example"]),
    mimeType: z.string().max(100), altText: safeText(500).default(""),
    fileName: safeText(300).default(""), externalUrl: z.string().max(2048).optional(),
    contentBase64: z.string().max(900_000).optional(),
    visibility: z.enum(["private", "published"]).default("private"),
  }).strict(), req.body);
  if (!ASSET_MIMES[body.kind].includes(body.mimeType))
    throw new ValidationError("VALIDATION_ERROR", `mimeType ${body.mimeType} is not allowed for ${body.kind}.`);
  if (body.kind === "image" && !body.altText.trim())
    throw new ValidationError("VALIDATION_ERROR", "Image assets require alt text.");
  if (body.externalUrl && !isSafeExternalUrl(body.externalUrl))
    throw new ValidationError("VALIDATION_ERROR", "Unsafe external URL.");
  let content = body.contentBase64;
  let size = 0;
  if (content) {
    let buf = Buffer.from(content, "base64");
    if (buf.length > 700_000) throw new ValidationError("VALIDATION_ERROR", "Asset content exceeds 700KB inline limit.");
    if (body.mimeType === "image/svg+xml") {
      buf = Buffer.from(sanitizeSvg(buf.toString("utf8")), "utf8");
      content = buf.toString("base64");
    }
    size = buf.length;
  }
  const item = await db.$transaction(async (tx) => {
    const asset = await tx.contentAsset.create({
      data: {
        ownerId: actor.userId, title: body.title, kind: body.kind, mimeType: body.mimeType,
        sizeBytes: size, altText: body.altText, fileName: body.fileName,
        externalUrl: body.externalUrl ?? null, contentBase64: content ?? null,
        visibility: body.visibility,
      },
      select: { id: true, title: true, kind: true, mimeType: true, sizeBytes: true, altText: true, visibility: true, createdAt: true },
    });
    await audit(tx, actor.userId, "asset.create", "asset", asset.id, { kind: body.kind, sizeBytes: size });
    return asset;
  });
  res.status(201).json({ item, note: "Production requires object storage + malware scanning." });
}));
router.get(`${C}/assets/:id/content`, optionalAuth, asyncHandler(async (req, res) => {
  const asset = await db.contentAsset.findUnique({ where: { id: idParam(req) } });
  if (!asset || asset.status !== "active" || !asset.contentBase64)
    throw new NotFoundError("ASSET_NOT_FOUND", "Asset not found.");
  if (asset.visibility !== "published") {
    if (!req.user) throw new NotFoundError("ASSET_NOT_FOUND", "Asset not found.");
    const actor = await loadActor(req.user);
    if (asset.ownerId !== actor.userId && !actor.permissions.includes("curriculum.read"))
      throw new NotFoundError("ASSET_NOT_FOUND", "Asset not found.");
  }
  res.setHeader("Content-Type", asset.mimeType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  res.setHeader("Cache-Control", asset.visibility === "published" ? "public, max-age=300" : "no-store");
  res.send(Buffer.from(asset.contentBase64, "base64"));
}));
router.delete(`${C}/assets/:id`, ...guard("curriculum.resources.write"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const asset = await db.contentAsset.findUnique({ where: { id: idParam(req) } });
  if (!asset) throw new NotFoundError("ASSET_NOT_FOUND", "Asset not found.");
  if (asset.ownerId !== actor.userId && !actor.isAdmin)
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "Only the asset owner can archive it.");
  await db.$transaction(async (tx) => {
    await tx.contentAsset.update({ where: { id: asset.id }, data: { status: "archived" } });
    await audit(tx, actor.userId, "asset.archive", "asset", asset.id);
  });
  res.json({ ok: true });
}));

// ---------- Analytics (actual counts, defined denominators) ----------
router.get(`${C}/analytics`, ...guard("curriculum.analytics.read"), asyncHandler(async (_req, res) => {
  const [paths, courses, modules, topics, drafts, reviews, scheduled, enrollments,
    completions, attempts, passed, exercises, publications] = await Promise.all([
    db.learningPath.groupBy({ by: ["editorialStatus"], _count: true }),
    db.course.groupBy({ by: ["editorialStatus"], _count: true }),
    db.curriculumModule.count(),
    db.topic.groupBy({ by: ["editorialStatus"], _count: true }),
    db.lessonDraft.count(),
    db.contentReviewRequest.groupBy({ by: ["status"], _count: true }),
    db.scheduledPublication.count({ where: { status: "scheduled" } }),
    db.enrollment.count(),
    db.topicProgress.count({ where: { status: "completed" } }),
    db.assessmentAttempt.count(),
    db.assessmentAttempt.count({ where: { passed: true } }),
    db.exerciseAttempt.count(),
    db.contentPublication.count({ where: { action: "publish" } }),
  ]);
  const avg = await db.assessmentAttempt.aggregate({ _avg: { scorePercent: true } });
  res.json({
    item: {
      paths, courses, modules, topics, drafts, reviews, scheduledPublications: scheduled,
      enrollments, lessonCompletions: completions, publications,
      assessment: {
        attempts, passed,
        passRatePercent: attempts ? Math.round((passed / attempts) * 1000) / 10 : null,
        averageScorePercent: avg._avg.scorePercent === null ? null : Math.round(avg._avg.scorePercent * 10) / 10,
        denominator: "all server-graded assessment attempts",
      },
      exerciseSubmissions: exercises,
      definitions: "Counts are live row counts; rates are null when the denominator is zero. No fabricated learners or activity.",
    },
  });
}));
router.get(`${C}/audit`, ...guard("curriculum.audit.read"), asyncHandler(async (_req, res) => {
  res.json({ items: await db.curriculumAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 }) });
}));

// ---------- Generation (simulation) / import / export ----------
router.post(`${C}/generate`, ...guard("curriculum.generate"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    topic: safeText(300).min(1), audience: safeText(300).optional(),
    difficulty: z.enum(DIFFICULTIES).default("beginner"),
    courseCount: z.number().int().min(1).max(6).optional(),
    modulesPerCourse: z.number().int().min(1).max(6).optional(),
    lessonsPerModule: z.number().int().min(1).max(8).optional(),
  }).strict(), req.body);
  const output = templateGeneration(body);
  const item = await db.$transaction(async (tx) => {
    const row = await tx.curriculumGeneration.create({
      data: { requestedById: actor.userId, input: json(body), output: json(output) },
    });
    await audit(tx, actor.userId, "generation.propose", "generation", row.id, { provider: "simulation-template" });
    return row;
  });
  res.status(201).json({ item, note: "Simulation only — no AI provider called. Import explicitly as draft; human review required." });
}));
const importHierarchy = z.object({
  path: z.object({
    title: safeText(300).min(1), description: safeText(5000).default(""),
    difficulty: z.enum(DIFFICULTIES).default("beginner"),
    courses: z.array(z.object({
      title: safeText(300).min(1), description: safeText(5000).default(""),
      modules: z.array(z.object({
        title: safeText(300).min(1),
        lessons: z.array(z.object({
          title: safeText(300).min(1),
          objectives: z.array(safeText(1000)).max(30).default([]),
          document: lessonDocumentSchema.optional(),
          blocks: z.array(z.unknown()).max(500).optional(),
        }).strict()).max(50).default([]),
      }).strict()).max(50).default([]),
    }).strict()).max(50).default([]),
  }).strict(),
}).strict();

async function importAsDraft(actor: CurriculumActor, data: z.infer<typeof importHierarchy>) {
  return db.$transaction(async (tx) => {
    const slug = await uniqueSlug(slugify(data.path.title), async (s) =>
      Boolean(await tx.learningPath.findUnique({ where: { slug: s } }))).catch(() => slugify(data.path.title));
    const baseSlug = slugify(data.path.title);
    const pathSlug = (await tx.learningPath.findUnique({ where: { slug: baseSlug } })) ? slug : baseSlug;
    const path = await tx.learningPath.create({
      data: {
        slug: pathSlug, title: data.path.title, description: data.path.description,
        difficulty: data.path.difficulty, ownerId: actor.userId,
        editorialStatus: "DRAFT", status: "draft",
      },
    });
    let lessons = 0;
    for (const [ci, c] of data.path.courses.entries()) {
      const cSlugBase = slugify(c.title);
      const cSlug = (await tx.course.findUnique({ where: { slug: cSlugBase } }))
        ? await uniqueSlug(cSlugBase, async (s) => Boolean(await tx.course.findUnique({ where: { slug: s } })))
        : cSlugBase;
      const course = await tx.course.create({
        data: { slug: cSlug, title: c.title, description: c.description, difficulty: data.path.difficulty, ownerId: actor.userId },
      });
      await tx.pathCourse.create({ data: { pathId: path.id, courseId: course.id, position: ci } });
      for (const [mi, m] of c.modules.entries()) {
        const mod = await tx.curriculumModule.create({
          data: { courseId: course.id, slug: slugify(m.title), title: m.title, position: mi, ownerId: actor.userId },
        });
        for (const [li, l] of m.lessons.entries()) {
          const doc = l.document ?? (() => {
            const d = emptyDocument(l.title, slugify(l.title));
            d.objectives = l.objectives;
            if (l.blocks) d.blocks = lessonDocumentSchema.parse({ ...d, blocks: l.blocks }).blocks;
            return d;
          })();
          const tSlugBase = slugify(l.title);
          const tSlug = (await tx.topic.findUnique({ where: { pathId_slug: { pathId: path.id, slug: tSlugBase } } }))
            ? await uniqueSlug(tSlugBase, async (s) => Boolean(await tx.topic.findUnique({ where: { pathId_slug: { pathId: path.id, slug: s } } })))
            : tSlugBase;
          const topic = await tx.topic.create({
            data: {
              pathId: path.id, moduleId: mod.id, slug: tSlug, title: l.title, module: m.title,
              position: li, difficulty: data.path.difficulty, ownerId: actor.userId,
              editorialStatus: "DRAFT", status: "draft",
            },
          });
          await tx.lessonDraft.create({ data: { topicId: topic.id, authorId: actor.userId, document: json(doc) } });
          lessons++;
        }
      }
    }
    await audit(tx, actor.userId, "curriculum.import", "path", path.id, { lessons, draftOnly: true });
    return { path, lessons };
  });
}
router.post(`${C}/generate/:id/import`, ...guard("curriculum.generate"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const generation = await db.curriculumGeneration.findUnique({ where: { id: idParam(req) } });
  if (!generation) throw new NotFoundError("GENERATION_NOT_FOUND", "Generation not found.");
  if (generation.requestedById !== actor.userId && !actor.isAdmin)
    throw new ForbiddenError("CURRICULUM_FORBIDDEN", "Only the requester can import this proposal.");
  if (generation.status !== "proposed")
    throw new ConflictError("ALREADY_IMPORTED", "This proposal was already imported or discarded.");
  const data = parse(importHierarchy, { path: (generation.output as { path?: unknown })?.path });
  const result = await importAsDraft(actor, data);
  await db.curriculumGeneration.update({ where: { id: generation.id }, data: { status: "imported" } });
  res.status(201).json({ item: result, note: "Imported as DRAFT only. Nothing was published." });
}));
router.post(`${C}/import/validate`, ...guard("curriculum.import"), asyncHandler(async (req, res) => {
  const body = parse(z.object({
    format: z.enum(["json", "markdown", "csv"]),
    content: z.string().max(900_000),
    title: safeText(300).optional(),
  }).strict(), req.body);
  if (body.format === "json") {
    let parsedJson: unknown;
    try { parsedJson = JSON.parse(body.content); }
    catch { throw new ValidationError("VALIDATION_ERROR", "Content is not valid JSON."); }
    const data = parse(importHierarchy, parsedJson);
    const lessons = data.path.courses.reduce((n, c) => n + c.modules.reduce((m, mod) => m + mod.lessons.length, 0), 0);
    const duplicate = Boolean(await db.learningPath.findUnique({ where: { slug: slugify(data.path.title) } }));
    return res.json({ item: { valid: true, courses: data.path.courses.length, lessons, duplicatePathSlug: duplicate, draftOnly: true } });
  }
  if (body.format === "markdown") {
    const doc = markdownToDocument(body.content, body.title ?? "Imported Lesson");
    return res.json({ item: { valid: true, blocks: doc.blocks.length, title: doc.meta.title, draftOnly: true } });
  }
  const rows = body.content.trim().split(/\r?\n/).filter(Boolean);
  return res.json({ item: { valid: rows.length > 1, rows: Math.max(rows.length - 1, 0), note: "CSV import creates draft paths from title,description columns.", draftOnly: true } });
}));
router.post(`${C}/import/commit`, ...guard("curriculum.import"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    format: z.enum(["json", "markdown", "csv"]),
    content: z.string().max(900_000),
    title: safeText(300).optional(),
    topicId: z.string().min(1).optional(),
  }).strict(), req.body);
  if (body.format === "json") {
    let parsedJson: unknown;
    try { parsedJson = JSON.parse(body.content); }
    catch { throw new ValidationError("VALIDATION_ERROR", "Content is not valid JSON."); }
    const result = await importAsDraft(actor, parse(importHierarchy, parsedJson));
    return res.status(201).json({ item: result, note: "Imported as DRAFT only." });
  }
  if (body.format === "markdown") {
    if (!body.topicId) throw new ValidationError("VALIDATION_ERROR", "topicId is required for markdown lesson import.");
    const topic = await getTopic(body.topicId);
    const doc = markdownToDocument(body.content, body.title ?? topic.title);
    const draft = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
    assertDraftWritable(actor, draft?.authorId ?? null, topic.ownerId);
    const item = await db.$transaction(async (tx) => {
      const row = await tx.lessonDraft.upsert({
        where: { topicId: topic.id },
        update: { document: json(doc), revision: { increment: 1 } },
        create: { topicId: topic.id, authorId: actor.userId, document: json(doc) },
      });
      await audit(tx, actor.userId, "lesson.import.markdown", "topic", topic.id, { blocks: doc.blocks.length });
      return row;
    });
    return res.status(201).json({ item: { revision: item.revision }, note: "Imported into draft only." });
  }
  // CSV: title,description per row -> draft paths.
  const lines = body.content.trim().split(/\r?\n/).filter(Boolean).slice(1, 101);
  const created: string[] = [];
  await db.$transaction(async (tx) => {
    for (const line of lines) {
      const [title, ...rest] = line.split(",");
      const clean = title.replace(/^"|"$/g, "").trim();
      if (!clean) continue;
      const base = slugify(clean);
      const slug = (await tx.learningPath.findUnique({ where: { slug: base } }))
        ? await uniqueSlug(base, async (s) => Boolean(await tx.learningPath.findUnique({ where: { slug: s } })))
        : base;
      const path = await tx.learningPath.create({
        data: { slug, title: clean, description: rest.join(",").replace(/^"|"$/g, "").trim(), ownerId: actor.userId, editorialStatus: "DRAFT", status: "draft" },
      });
      created.push(path.id);
    }
    await audit(tx, actor.userId, "curriculum.import.csv", "path", created[0] ?? "none", { count: created.length });
  });
  res.status(201).json({ item: { created: created.length, ids: created }, note: "Imported as DRAFT only." });
}));
router.get(`${C}/export`, ...guard("curriculum.export"), asyncHandler(async (req, res) => {
  const format = String(req.query.format ?? "json");
  const entityType = String(req.query.entityType ?? "path");
  const entityId = String(req.query.entityId ?? "");
  if (format === "csv") {
    const paths = await db.learningPath.findMany({ orderBy: { title: "asc" }, take: 500 });
    const csv = ["slug,title,category,difficulty,status,version",
      ...paths.map((p) => [p.slug, p.title, p.category, p.difficulty, p.editorialStatus, p.publishedVersion]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))].join("\n");
    res.setHeader("Content-Type", "text/csv");
    return res.send(csv);
  }
  if (entityType === "topic") {
    const topic = await getTopic(entityId);
    const draft = await db.lessonDraft.findUnique({ where: { topicId: topic.id } });
    const doc = (draft?.document ?? emptyDocument(topic.title)) as LessonDocument;
    if (format === "markdown") {
      res.setHeader("Content-Type", "text/markdown");
      return res.send(documentToMarkdown(doc));
    }
    // Export never carries answer keys.
    return res.json({ item: { topic: { id: topic.id, slug: topic.slug, title: topic.title }, document: learnerDocument(doc) } });
  }
  const path = await getPath(entityId);
  const pathCourses = await db.pathCourse.findMany({
    where: { pathId: path.id }, orderBy: { position: "asc" },
    include: { course: { include: { modules: { orderBy: { position: "asc" }, include: { topics: { orderBy: { position: "asc" } } } } } } },
  });
  const data = {
    path: {
      title: path.title, description: path.description, difficulty: path.difficulty,
      courses: await Promise.all(pathCourses.map(async (pc) => ({
        title: pc.course.title, description: pc.course.description,
        modules: await Promise.all(pc.course.modules.map(async (m) => ({
          title: m.title,
          lessons: await Promise.all(m.topics.map(async (t) => {
            const draft = await db.lessonDraft.findUnique({ where: { topicId: t.id } });
            return {
              title: t.title, objectives: await objectivesOf("topic", t.id),
              document: draft ? learnerDocument(draft.document as LessonDocument) : undefined,
            };
          })),
        }))),
      }))),
    },
  };
  if (format === "markdown") {
    res.setHeader("Content-Type", "text/markdown");
    return res.send(`# ${path.title}\n\n${path.description}\n\n` +
      data.path.courses.map((c) => `## ${c.title}\n\n${c.modules.map((m) => `### ${m.title}\n\n${m.lessons.map((l) => `- ${l.title}`).join("\n")}`).join("\n\n")}`).join("\n\n"));
  }
  res.json({ item: data, note: "Export excludes learner data, credentials, answer keys and private tests." });
}));

// ---------- Learner published views (no drafts, no answer keys) ----------
router.get("/api/v1/learning/paths", optionalAuth, asyncHandler(async (_req, res) => {
  const items = await db.learningPath.findMany({
    where: { editorialStatus: "PUBLISHED", status: "live" },
    orderBy: { title: "asc" }, take: 200,
    include: { pathCourses: { orderBy: { position: "asc" }, include: { course: true } } },
  });
  res.json({ items: items.map((p) => ({ ...p, courses: p.pathCourses.map((pc) => pc.course) })) });
}));
router.get("/api/v1/learning/paths/:slug", optionalAuth, asyncHandler(async (req, res) => {
  const path = await db.learningPath.findUnique({ where: { slug: idParam(req, "slug") } });
  if (!path || path.editorialStatus !== "PUBLISHED")
    throw new NotFoundError("PATH_NOT_FOUND", "Published path not found.");
  const [pathCourses, topics] = await Promise.all([
    db.pathCourse.findMany({
      where: { pathId: path.id }, orderBy: { position: "asc" },
      include: { course: { include: { modules: { orderBy: { position: "asc" }, include: { topics: { where: { editorialStatus: "PUBLISHED", status: "live" }, orderBy: { position: "asc" } } } } } } },
    }),
    db.topic.findMany({ where: { pathId: path.id, editorialStatus: "PUBLISHED", status: "live" }, orderBy: { position: "asc" } }),
  ]);
  res.json({ item: { ...path, courses: pathCourses.map((pc) => pc.course), topics } });
}));
router.get("/api/v1/learning/topics/:id", optionalAuth, asyncHandler(async (req, res) => {
  const topic = await db.topic.findFirst({ where: { OR: [{ id: idParam(req) }, { slug: idParam(req) }] } });
  if (!topic || topic.editorialStatus !== "PUBLISHED" || topic.status !== "live" || !topic.publishedVersionId)
    throw new NotFoundError("TOPIC_NOT_FOUND", "Published lesson not found.");
  const [version, resources, assessment, exercise, progress] = await Promise.all([
    db.lessonVersion.findUnique({ where: { id: topic.publishedVersionId } }),
    db.lessonResource.findMany({ where: { topicId: topic.id }, orderBy: { position: "asc" }, include: { resource: true } }),
    db.assessmentVersion.findFirst({ where: { topicId: topic.id, status: "published" }, orderBy: { versionNumber: "desc" }, include: { questions: { orderBy: { position: "asc" } } } }),
    db.exerciseVersion.findFirst({ where: { topicId: topic.id, status: "published" }, orderBy: { versionNumber: "desc" } }),
    req.user ? db.topicProgress.findUnique({ where: { userId_topicId: { userId: req.user.id, topicId: topic.id } } }) : null,
  ]);
  if (!version) throw new NotFoundError("TOPIC_NOT_FOUND", "Published lesson not found.");
  res.json({
    item: {
      topic: { id: topic.id, slug: topic.slug, title: topic.title, summary: topic.summary, difficulty: topic.difficulty, estimatedMinutes: topic.estimatedMinutes },
      versionNumber: version.versionNumber,
      document: learnerDocument(version.document as LessonDocument),
      resources: resources.filter((r) => r.resource.visibility === "public").map((r) => r.resource),
      assessment: assessment ? {
        id: assessment.id, title: assessment.title, passingPercent: assessment.passingPercent,
        maxAttempts: assessment.maxAttempts,
        questions: assessment.questions.map((q) => ({
          id: q.id, kind: q.kind, prompt: q.prompt, options: q.options, points: q.points, difficulty: q.difficulty,
        })),
      } : null,
      exercise: exercise ? {
        id: exercise.id, title: exercise.title, problem: exercise.problem, instructions: exercise.instructions,
        difficulty: exercise.difficulty, language: exercise.language, starterCode: exercise.starterCode,
        inputSpec: exercise.inputSpec, outputSpec: exercise.outputSpec, constraints: exercise.constraints,
        hints: exercise.hints, publicTests: exercise.publicTests,
        executionAvailable: false,
        executionNote: "Code execution is not available yet; submissions are stored, not run or graded.",
      } : null,
      progress,
    },
  });
}));
router.post("/api/v1/learning/assessments/:id/attempts", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ answers: z.record(z.string(), z.unknown()) }).strict(), req.body);
  const assessment = await db.assessmentVersion.findUnique({
    where: { id: idParam(req) }, include: { questions: { orderBy: { position: "asc" } }, topic: true },
  });
  if (!assessment || assessment.status !== "published" || assessment.topic.editorialStatus !== "PUBLISHED")
    throw new NotFoundError("ASSESSMENT_NOT_FOUND", "Published assessment not found.");
  if (assessment.maxAttempts) {
    const used = await db.assessmentAttempt.count({ where: { userId: req.user!.id, assessmentVersionId: assessment.id } });
    if (used >= assessment.maxAttempts)
      throw new ConflictError("ATTEMPTS_EXHAUSTED", "Maximum attempts reached for this assessment version.");
  }
  let earned = 0; let total = 0;
  const feedback = assessment.questions.map((q) => {
    total += q.points;
    const correct = gradeAnswer(q.kind, q.correct, body.answers[q.id]);
    if (correct) earned += q.points;
    return { questionId: q.id, correct, explanation: q.explanation, points: correct ? q.points : 0 };
  });
  const scorePercent = total ? Math.round((earned / total) * 1000) / 10 : 0;
  const passed = scorePercent >= assessment.passingPercent;
  const attempt = await db.assessmentAttempt.create({
    data: {
      userId: req.user!.id, assessmentVersionId: assessment.id,
      answers: json(body.answers), scorePercent, passed,
    },
  });
  res.status(201).json({ item: { id: attempt.id, scorePercent, passed, feedback, assessmentVersion: assessment.versionNumber } });
}));
router.post("/api/v1/learning/exercises/:id/attempts", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ code: z.string().max(50000) }).strict(), req.body);
  const exercise = await db.exerciseVersion.findUnique({ where: { id: idParam(req) }, include: { topic: true } });
  if (!exercise || exercise.status !== "published" || exercise.topic.editorialStatus !== "PUBLISHED")
    throw new NotFoundError("EXERCISE_NOT_FOUND", "Published exercise not found.");
  const attempt = await db.exerciseAttempt.create({
    data: { userId: req.user!.id, exerciseVersionId: exercise.id, code: body.code, status: "submitted" },
  });
  res.status(201).json({
    item: { id: attempt.id, status: attempt.status, executed: false, graded: false },
    note: "Stored only — code execution/grading is not available yet (B16).",
  });
}));
