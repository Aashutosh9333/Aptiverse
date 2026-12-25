// B15 Career Preparation / Resume Builder API (P39). Base /api/v1.
// Orchestration layer over B01-B14. All personal career data is
// private to the owner (scoped in-query); sharing is explicit and
// revocable. Guests may read the role catalogue + templates only.
// Readiness is "Career Preparation Readiness" — never a hiring
// probability. Applications are never auto-submitted; AI is a labelled
// B17 boundary (unavailable), deterministic templates are operational.
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, UnavailableError, ValidationError,
} from "../../shared/errors.js";
import { parse } from "../admin/shared.js";
import { auditStandalone } from "../audit/core.js";
import {
  CAREER_STAGES, GAP_METHODOLOGY, INTERVIEW_CATEGORIES, READINESS_LABEL,
  analyzeAts, analyzeResumeQuality, coverLetterSchema, coverLetterTemplate,
  coverLetterToText, emptyResumeContent, generateRoadmapItems, matchJob,
  normalizeSkill, renderPdf, resumeContentSchema, resumePdfBlocks,
  resumeToText, summaryTemplate, type ResumeContent,
} from "./core.js";
import {
  aggregatedSkills, awardMilestone, evaluateMilestones, gapsForGoal,
  readinessForGoal, recordCareerActivity, roleRequirements,
} from "./service.js";

export const router = Router();
const writeLimit = createRateLimiter({ name: "career-write", windowMs: 15 * 60_000, max: 300 });
const exportLimit = createRateLimiter({ name: "career-export", windowMs: 15 * 60_000, max: 60 });
const id = (req: Request, name = "id") => String(req.params[name]);
const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

function requireFullAccount(req: Request): string {
  if (!req.user) throw new ForbiddenError("ACCOUNT_REQUIRED", "Sign in first.");
  if (req.user.isAnonymous) {
    throw new ForbiddenError("ACCOUNT_REQUIRED", "Create a full account to use career preparation.");
  }
  return req.user.id;
}
const auth = [requireAuth, writeLimit] as const;

// ---------- catalogue (public guidance) ----------
router.get("/api/v1/career/roles", optionalAuth, asyncHandler(async (req, res) => {
  const q = parse(z.object({ q: z.string().max(120).optional() }).passthrough(), req.query);
  const roles = await db.careerRole.findMany({
    where: {
      status: "published",
      ...(q.q ? { title: { contains: q.q, mode: "insensitive" as const } } : {}),
    },
    orderBy: { title: "asc" },
    include: {
      versions: {
        orderBy: { version: "desc" }, take: 1,
        include: { skills: { orderBy: { position: "asc" } } },
      },
    },
  });
  res.json({
    items: roles.map((r) => ({
      id: r.id, slug: r.slug, title: r.title, description: r.description,
      experienceLevel: r.experienceLevel, responsibilities: r.responsibilities,
      tools: r.tools, interviewCategories: r.interviewCategories,
      learningPathSlugs: r.learningPathSlugs,
      requirements: (r.versions[0]?.skills ?? []).map((s) => ({
        skillName: s.skillName, category: s.category, level: s.requirementLevel,
        importance: s.importance, weight: s.weight,
      })),
      sourceNote: "Curated platform guidance — not a claim about every employer or live market demand.",
    })),
  });
}));
router.get("/api/v1/career/roles/:id", optionalAuth, asyncHandler(async (req, res) => {
  const { role, requirements } = await roleRequirements(id(req));
  if (!role) throw new NotFoundError("ROLE_NOT_FOUND", "Career role not found.");
  const full = await db.careerRole.findUnique({ where: { id: role.id } });
  res.json({ item: { ...full, requirements } });
}));
router.get("/api/v1/career/roles/:id/requirements", optionalAuth, asyncHandler(async (req, res) => {
  const { role, versionId, requirements } = await roleRequirements(id(req));
  if (!role) throw new NotFoundError("ROLE_NOT_FOUND", "Career role not found.");
  res.json({ item: { roleId: role.id, roleTitle: role.title, versionId, requirements } });
}));
router.get("/api/v1/career/templates", optionalAuth, asyncHandler(async (_req, res) => {
  const items = await db.resumeTemplate.findMany({
    where: { status: "published" }, orderBy: { name: "asc" },
  });
  res.json({
    items: items.map((t) => ({
      id: t.id, slug: t.slug, name: t.name, description: t.description,
      columns: t.columns, atsFriendly: t.atsFriendly, version: t.version,
    })),
  });
}));
router.get("/api/v1/career/ai/status", optionalAuth, asyncHandler(async (_req, res) => {
  res.json({
    item: {
      available: false,
      label: "AI career assistant arrives with B17 (centralized AI). Deterministic templates and rule-based recommendations are operational now; simulations are labelled and never presented as real AI output.",
      capabilities: ["resume-suggestions", "cover-letter-assistance", "roadmap-refinement", "skill-gap-explanation", "job-description-analysis", "interview-guidance", "summary-improvement"],
    },
  });
}));
router.post("/api/v1/career/ai/requests", ...auth, asyncHandler(async (req) => {
  requireFullAccount(req);
  throw new UnavailableError("AI_UNAVAILABLE",
    "AI career assistance is not configured (B17 boundary). No career document was sent to any external provider.");
}));

// ---------- profile ----------
const profileSchema = z.object({
  stage: z.enum(CAREER_STAGES).optional(),
  experienceLevel: z.string().max(40).optional(),
  targetIndustry: z.string().max(160).optional(),
  domains: z.array(z.string().max(80)).max(20).optional(),
  employmentTypes: z.array(z.string().max(40)).max(10).optional(),
  workModes: z.array(z.string().max(40)).max(10).optional(),
  locations: z.array(z.string().max(120)).max(20).optional(),
  targetCompensation: z.number().int().min(0).max(100_000_000).nullable().optional(),
  currency: z.string().max(8).optional(),
  weeklyHours: z.number().int().min(1).max(80).optional(),
  interests: z.array(z.string().max(80)).max(30).optional(),
  shareWithInstitution: z.boolean().optional(),
});
async function getOrCreateProfile(userId: string) {
  return db.careerProfile.upsert({
    where: { userId }, update: {}, create: { userId },
  });
}
router.get("/api/v1/users/me/career/profile", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  res.json({ item: await getOrCreateProfile(userId) });
}));
router.patch("/api/v1/users/me/career/profile", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(profileSchema, req.body);
  await getOrCreateProfile(userId);
  const item = await db.$transaction(async (tx) => {
    const updated = await tx.careerProfile.update({
      where: { userId },
      data: { ...body, version: { increment: 1 } },
    });
    // Mirror shared fields into the B08 settings surface.
    await tx.careerPreference.upsert({
      where: { userId },
      update: {
        ...(body.workModes ? { workModes: body.workModes } : {}),
        ...(body.locations ? { locations: body.locations } : {}),
        ...(body.targetCompensation !== undefined
          ? { salaryMin: body.targetCompensation } : {}),
        ...(body.currency ? { currency: body.currency } : {}),
      },
      create: {
        userId, workModes: body.workModes ?? [], locations: body.locations ?? [],
        salaryMin: body.targetCompensation ?? null, currency: body.currency ?? "INR",
      },
    });
    return updated;
  });
  res.json({ item });
}));

// ---------- goals ----------
const goalSchema = z.object({
  roleId: z.string().max(120),
  targetDate: z.string().datetime().nullable().optional(),
  priority: z.number().int().min(1).max(10).optional(),
  weeklyHours: z.number().int().min(1).max(80).optional(),
  isPrimary: z.boolean().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "COMPLETED", "CANCELLED", "ARCHIVED"]).optional(),
});
const goalDto = (g: {
  id: string; roleId: string; targetDate: Date | null; priority: number;
  status: string; isPrimary: boolean; weeklyHours: number;
  role?: { title: string }; createdAt: Date; completedAt: Date | null;
}) => ({
  id: g.id, roleId: g.roleId, roleTitle: g.role?.title ?? "",
  targetDate: iso(g.targetDate), priority: g.priority, status: g.status,
  isPrimary: g.isPrimary, weeklyHours: g.weeklyHours,
  createdAt: iso(g.createdAt), completedAt: iso(g.completedAt),
  note: g.status === "COMPLETED"
    ? "Goal completion records preparation completion; it does not imply employment was secured."
    : undefined,
});
async function ownGoal(userId: string, goalId: string) {
  const goal = await db.careerGoal.findFirst({
    where: { id: goalId, userId }, include: { role: true },
  });
  if (!goal) throw new NotFoundError("GOAL_NOT_FOUND", "Career goal not found.");
  return goal;
}
router.get("/api/v1/users/me/career/goals", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goals = await db.careerGoal.findMany({
    where: { userId, status: { not: "ARCHIVED" } },
    include: { role: true }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
  });
  res.json({ items: goals.map(goalDto) });
}));
router.post("/api/v1/users/me/career/goals", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(goalSchema, req.body);
  const { role, versionId } = await roleRequirements(body.roleId);
  if (!role) throw new ValidationError("INVALID_ROLE", "Target role does not exist in the catalogue.");
  if (body.targetDate && new Date(body.targetDate) < new Date()) {
    throw new ValidationError("INVALID_TARGET_DATE", "Target date must be in the future.");
  }
  const existing = await db.careerGoal.count({ where: { userId } });
  const goal = await db.$transaction(async (tx) => {
    if (body.isPrimary || existing === 0) {
      await tx.careerGoal.updateMany({ where: { userId }, data: { isPrimary: false } });
    }
    return tx.careerGoal.create({
      data: {
        userId, roleId: role.id, roleVersionId: versionId,
        targetDate: body.targetDate ? new Date(body.targetDate) : null,
        priority: body.priority ?? 1, weeklyHours: body.weeklyHours ?? 10,
        isPrimary: body.isPrimary ?? existing === 0,
        status: body.status ?? "ACTIVE",
      },
      include: { role: true },
    });
  });
  await awardMilestone(userId, "first_goal", goal.id);
  await recordCareerActivity(userId, "goal_created", goal.id, `Career goal: ${role.title}`);
  res.status(201).json({ item: goalDto(goal) });
}));
router.patch("/api/v1/career/goals/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  const body = parse(goalSchema.partial(), req.body);
  const updated = await db.$transaction(async (tx) => {
    if (body.isPrimary) {
      await tx.careerGoal.updateMany({ where: { userId }, data: { isPrimary: false } });
    }
    return tx.careerGoal.update({
      where: { id: goal.id },
      data: {
        ...(body.targetDate !== undefined
          ? { targetDate: body.targetDate ? new Date(body.targetDate) : null } : {}),
        ...(body.priority !== undefined ? { priority: body.priority } : {}),
        ...(body.weeklyHours !== undefined ? { weeklyHours: body.weeklyHours } : {}),
        ...(body.isPrimary !== undefined ? { isPrimary: body.isPrimary } : {}),
        ...(body.status ? { status: body.status } : {}),
        version: { increment: 1 },
      },
      include: { role: true },
    });
  });
  res.json({ item: goalDto(updated) });
}));
router.delete("/api/v1/career/goals/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  await db.careerGoal.update({
    where: { id: goal.id }, data: { status: "ARCHIVED", isPrimary: false },
  });
  res.status(204).send();
}));
for (const [action, status] of [["activate", "ACTIVE"], ["complete", "COMPLETED"]] as const) {
  router.post(`/api/v1/career/goals/:id/${action}`, ...auth, asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const goal = await ownGoal(userId, id(req));
    const updated = await db.careerGoal.update({
      where: { id: goal.id },
      data: {
        status,
        ...(status === "COMPLETED" ? { completedAt: new Date() } : {}),
        version: { increment: 1 },
      },
      include: { role: true },
    });
    res.json({ item: goalDto(updated) });
  }));
}

// ---------- skill gaps / readiness / roadmap ----------
router.get("/api/v1/career/goals/:id/skill-gaps", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  const { roleTitle, gaps, aggregated } = await gapsForGoal(userId, goal.roleId);
  res.json({
    item: {
      goalId: goal.id, roleTitle, methodologyVersion: GAP_METHODOLOGY,
      items: gaps,
      summary: {
        satisfied: gaps.filter((g) => g.classification === "SATISFIED").length,
        partiallySupported: gaps.filter((g) => g.classification === "PARTIALLY_SUPPORTED").length,
        missing: gaps.filter((g) => g.classification === "MISSING").length,
        insufficientEvidence: gaps.filter((g) => g.classification === "INSUFFICIENT_EVIDENCE").length,
        total: gaps.length,
      },
      skillProfile: aggregated,
      note: "Missing evidence is not missing ability. Self-reported skills are never shown as verified.",
    },
  });
}));
router.get("/api/v1/career/roles/:id/skill-comparison", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const { roleTitle, gaps } = await gapsForGoal(userId, id(req));
  if (!roleTitle) throw new NotFoundError("ROLE_NOT_FOUND", "Career role not found.");
  res.json({ item: { roleTitle, items: gaps, methodologyVersion: GAP_METHODOLOGY } });
}));
router.get("/api/v1/career/goals/:id/readiness", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  const { readiness } = await readinessForGoal(userId, goal.id, goal.roleId);
  res.json({ item: { goalId: goal.id, ...readiness } });
}));
router.post("/api/v1/career/goals/:id/readiness/recalculate", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  const { readiness } = await readinessForGoal(userId, goal.id, goal.roleId);
  const snap = await db.careerReadinessSnapshot.create({
    data: {
      userId, goalId: goal.id, methodologyVersion: readiness.methodologyVersion,
      score: readiness.score, components: readiness.components,
      dataCoverage: readiness.dataCoverage,
    },
  });
  res.json({ item: { goalId: goal.id, snapshotId: snap.id, calculatedAt: iso(snap.calculatedAt), ...readiness } });
}));
router.get("/api/v1/career/goals/:id/readiness/history", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  const items = await db.careerReadinessSnapshot.findMany({
    where: { goalId: goal.id, userId }, orderBy: { calculatedAt: "desc" }, take: 50,
  });
  res.json({
    items: items.map((s) => ({
      id: s.id, score: s.score, label: READINESS_LABEL,
      methodologyVersion: s.methodologyVersion, dataCoverage: s.dataCoverage,
      components: s.components, calculatedAt: iso(s.calculatedAt),
    })),
  });
}));
async function roadmapDto(planId: string) {
  const plan = await db.careerPlan.findUniqueOrThrow({
    where: { id: planId },
    include: { items: { orderBy: { position: "asc" } } },
  });
  const phases = new Map<string, typeof plan.items>();
  for (const item of plan.items) {
    phases.set(item.phase, [...(phases.get(item.phase) ?? []), item]);
  }
  return {
    planId: plan.id, goalId: plan.goalId, version: plan.version, status: plan.status,
    estimateNote: "Duration figures are estimates based on your weekly availability, not guarantees.",
    phases: [...phases.entries()].map(([key, items]) => ({
      key, items: items.map((i) => ({
        id: i.id, title: i.title, detail: i.detail, kind: i.kind,
        skillName: i.skillName, resourceRef: i.resourceRef,
        estimateHours: i.estimateHours, dueAt: iso(i.dueAt), status: i.status,
      })),
    })),
  };
}
async function generateRoadmap(userId: string, goalId: string, roleId: string, roleTitle: string) {
  const { gaps } = await gapsForGoal(userId, roleId);
  const seeds = generateRoadmapItems(gaps, roleTitle);
  // Attach real published learning paths / projects where they exist.
  const paths = await db.learningPath.findMany({
    where: { editorialStatus: "PUBLISHED" }, select: { slug: true, title: true },
  });
  const projects = await db.project.findMany({
    where: { status: "published", visibility: "public" },
    select: { slug: true, title: true }, take: 20,
  });
  const latest = await db.careerPlan.findFirst({
    where: { goalId }, orderBy: { version: "desc" },
  });
  const completedTitles = new Set(
    latest
      ? (await db.careerPlanItem.findMany({
          where: { planId: latest.id, status: "completed" }, select: { title: true },
        })).map((i) => i.title)
      : [],
  );
  const plan = await db.$transaction(async (tx) => {
    if (latest) {
      await tx.careerPlan.update({ where: { id: latest.id }, data: { status: "superseded" } });
    }
    return tx.careerPlan.create({
      data: {
        goalId, userId, version: (latest?.version ?? 0) + 1,
        items: {
          create: seeds.map((s, i) => ({
            phase: s.phase, kind: s.kind, title: s.title, detail: s.detail,
            skillName: s.skillName, estimateHours: s.estimateHours, position: i,
            status: completedTitles.has(s.title) ? "completed" : "todo",
            completedAt: completedTitles.has(s.title) ? new Date() : null,
            resourceRef: s.kind === "learning" && paths[0]
              ? `/learn/${paths[0].slug}`
              : s.kind === "project" && projects[0]
                ? `/projects/${projects[0].slug}` : null,
          })),
        },
      },
    });
  });
  await awardMilestone(userId, "roadmap_generated", goalId);
  return roadmapDto(plan.id);
}
router.get("/api/v1/career/goals/:id/roadmap", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  const plan = await db.careerPlan.findFirst({
    where: { goalId: goal.id, userId, status: "active" },
    orderBy: { version: "desc" },
  });
  if (!plan) {
    res.json({ item: null, message: "No roadmap yet. Generate one from your skill gaps." });
    return;
  }
  res.json({ item: await roadmapDto(plan.id) });
}));
router.post("/api/v1/career/goals/:id/roadmap/generate", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await ownGoal(userId, id(req));
  res.status(201).json({ item: await generateRoadmap(userId, goal.id, goal.roleId, goal.role.title) });
}));
router.post("/api/v1/career/plans/:id/regenerate", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const plan = await db.careerPlan.findFirst({ where: { id: id(req), userId } });
  if (!plan) throw new NotFoundError("PLAN_NOT_FOUND", "Career plan not found.");
  const goal = await ownGoal(userId, plan.goalId);
  res.json({ item: await generateRoadmap(userId, goal.id, goal.roleId, goal.role.title) });
}));
router.patch("/api/v1/career/plans/:planId/items/:itemId", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const plan = await db.careerPlan.findFirst({ where: { id: id(req, "planId"), userId } });
  if (!plan) throw new NotFoundError("PLAN_NOT_FOUND", "Career plan not found.");
  const body = parse(z.object({
    status: z.enum(["todo", "in_progress", "completed", "skipped"]).optional(),
    dueAt: z.string().datetime().nullable().optional(),
  }), req.body);
  const item = await db.careerPlanItem.updateMany({
    where: { id: id(req, "itemId"), planId: plan.id },
    data: {
      ...(body.status ? {
        status: body.status,
        completedAt: body.status === "completed" ? new Date() : null,
      } : {}),
      ...(body.dueAt !== undefined ? { dueAt: body.dueAt ? new Date(body.dueAt) : null } : {}),
    },
  });
  if (item.count === 0) throw new NotFoundError("ITEM_NOT_FOUND", "Roadmap item not found.");
  res.json({ item: await roadmapDto(plan.id) });
}));

// ---------- recommendations (orchestration, never invented content) ----------
router.get("/api/v1/users/me/career/recommendations/learning", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await db.careerGoal.findFirst({
    where: { userId, isPrimary: true, status: "ACTIVE" }, include: { role: true },
  });
  const paths = await db.learningPath.findMany({
    where: { editorialStatus: "PUBLISHED" },
    select: { slug: true, title: true, description: true, category: true, difficulty: true },
  });
  const resources = await db.resource.findMany({
    where: { visibility: "public" }, take: 20,
    select: { id: true, title: true, type: true, url: true, tags: true, level: true },
  });
  let gapSkills: string[] = [];
  if (goal) {
    const { gaps } = await gapsForGoal(userId, goal.roleId);
    gapSkills = gaps.filter((g) => g.classification !== "SATISFIED").map((g) => g.skillName);
  }
  const scored = resources.map((r) => ({
    ...r,
    relevance: r.tags.filter((t) =>
      gapSkills.some((g) => normalizeSkill(g) === normalizeSkill(t))).length,
  })).sort((a, b) => b.relevance - a.relevance);
  res.json({
    item: {
      goalRole: goal?.role.title ?? null,
      gapSkills,
      learningPaths: paths.map((p) => ({
        ...p, href: `/learn/${p.slug}`,
        explanation: goal?.role.learningPathSlugs.includes(p.slug)
          ? `Recommended path for ${goal.role.title} (B09 published curriculum).`
          : "Published AptiVerse learning path.",
      })),
      resources: scored.slice(0, 10).map((r) => ({
        ...r,
        explanation: r.relevance
          ? "Matches a current skill gap for your target role."
          : "Published resource from the B07 library.",
      })),
      note: "Only published, accessible content is recommended. Nothing is invented.",
    },
  });
}));
router.get("/api/v1/users/me/career/recommendations/projects", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await db.careerGoal.findFirst({
    where: { userId, isPrimary: true, status: "ACTIVE" }, include: { role: true },
  });
  let gapSkills: string[] = [];
  if (goal) {
    const { gaps } = await gapsForGoal(userId, goal.roleId);
    gapSkills = gaps.filter((g) => g.classification !== "SATISFIED").map((g) => g.skillName);
  }
  const enrolled = new Set((await db.projectEnrollment.findMany({
    where: { userId }, select: { projectId: true },
  })).map((e) => e.projectId));
  const projects = await db.project.findMany({
    where: { status: "published", visibility: "public" },
    include: { skills: { include: { skill: true } } },
    take: 50,
  });
  const items = projects.map((p) => {
    const skillNames = p.skills.map((s) => s.skill.name);
    const overlap = skillNames.filter((n) =>
      gapSkills.some((g) => normalizeSkill(g) === normalizeSkill(n)));
    return {
      id: p.id, slug: p.slug, title: p.title, summary: p.summary,
      level: p.level, skills: skillNames, enrolled: enrolled.has(p.id),
      href: `/projects/${p.slug}`,
      relevance: overlap.length,
      explanation: overlap.length
        ? `Practises your gap skill(s): ${overlap.join(", ")} (B02 catalogue).`
        : "Published B02 project relevant to general preparation.",
    };
  }).sort((a, b) => b.relevance - a.relevance).slice(0, 10);
  res.json({ items, note: "Enrollment/progress stay in B02; B15 only recommends." });
}));

// ---------- preparation tasks ----------
const taskSchema = z.object({
  title: z.string().trim().min(2).max(300),
  area: z.string().max(80).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  dueAt: z.string().datetime().nullable().optional(),
  goalId: z.string().max(64).nullable().optional(),
  linkedRef: z.string().max(300).nullable().optional(),
});
const taskDto = (t: {
  id: string; title: string; area: string; priority: string;
  dueAt: Date | null; status: string; completionKind: string | null;
  linkedRef: string | null; position: number; completedAt: Date | null;
}) => ({
  id: t.id, title: t.title, area: t.area, priority: t.priority,
  dueAt: iso(t.dueAt), status: t.status, completionKind: t.completionKind,
  linkedRef: t.linkedRef, position: t.position, completedAt: iso(t.completedAt),
  note: t.completionKind === "user_marked"
    ? "User-marked completion is not verified technical evidence." : undefined,
});
router.get("/api/v1/users/me/career/tasks", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const tasks = await db.careerTask.findMany({
    where: { userId }, orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "asc" }],
  });
  res.json({ items: tasks.map(taskDto) });
}));
router.post("/api/v1/users/me/career/tasks", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(taskSchema, req.body);
  const count = await db.careerTask.count({ where: { userId } });
  const task = await db.careerTask.create({
    data: {
      userId, title: body.title, area: body.area ?? "General",
      priority: body.priority ?? "medium",
      dueAt: body.dueAt ? new Date(body.dueAt) : null,
      goalId: body.goalId ?? null, linkedRef: body.linkedRef ?? null,
      position: count,
    },
  });
  res.status(201).json({ item: taskDto(task) });
}));
router.patch("/api/v1/career/tasks/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(taskSchema.partial().extend({
    status: z.enum(["todo", "in_progress", "completed"]).optional(),
    position: z.number().int().min(0).max(10000).optional(),
  }), req.body);
  const existing = await db.careerTask.findFirst({ where: { id: id(req), userId } });
  if (!existing) throw new NotFoundError("TASK_NOT_FOUND", "Task not found.");
  const task = await db.careerTask.update({
    where: { id: existing.id },
    data: {
      ...(body.title ? { title: body.title } : {}),
      ...(body.area ? { area: body.area } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(body.dueAt !== undefined ? { dueAt: body.dueAt ? new Date(body.dueAt) : null } : {}),
      ...(body.position !== undefined ? { position: body.position } : {}),
      ...(body.status ? {
        status: body.status,
        completionKind: body.status === "completed" ? "user_marked" : null,
        completedAt: body.status === "completed" ? new Date() : null,
      } : {}),
    },
  });
  res.json({ item: taskDto(task) });
}));
router.delete("/api/v1/career/tasks/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const deleted = await db.careerTask.deleteMany({ where: { id: id(req), userId } });
  if (!deleted.count) throw new NotFoundError("TASK_NOT_FOUND", "Task not found.");
  res.status(204).send();
}));

// ---------- resumes ----------
const resumeCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(["general", "frontend", "backend", "fullstack", "job-specific", "internship", "academic"]).optional(),
  templateSlug: z.string().max(80).optional(),
  targetRoleId: z.string().max(120).nullable().optional(),
  content: resumeContentSchema.optional(),
});
type ResumeRow = Awaited<ReturnType<typeof db.resume.findFirstOrThrow>>;
const resumeDto = (r: ResumeRow) => ({
  id: r.id, title: r.title, kind: r.kind, templateSlug: r.templateSlug,
  targetRoleId: r.targetRoleId, targetJobId: r.targetJobId, status: r.status,
  revision: r.revision, content: r.content,
  createdAt: iso(r.createdAt), updatedAt: iso(r.updatedAt),
  visibility: "private",
});
async function ownResume(userId: string, resumeId: string) {
  const resume = await db.resume.findFirst({ where: { id: resumeId, userId } });
  if (!resume) throw new NotFoundError("RESUME_NOT_FOUND", "Resume not found.");
  return resume;
}
router.get("/api/v1/users/me/resumes", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await db.resume.findMany({
    where: { userId, status: { not: "deleted" } },
    orderBy: { updatedAt: "desc" },
  });
  res.json({ items: items.map(resumeDto) });
}));
router.post("/api/v1/resumes", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(resumeCreateSchema, req.body);
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const template = body.templateSlug
    ? await db.resumeTemplate.findUnique({ where: { slug: body.templateSlug } })
    : null;
  if (body.templateSlug && !template) {
    throw new ValidationError("INVALID_TEMPLATE", "Resume template does not exist.");
  }
  const resume = await db.resume.create({
    data: {
      userId, title: body.title, kind: body.kind ?? "general",
      templateSlug: body.templateSlug ?? "minimal-ats",
      templateId: template?.id ?? null,
      targetRoleId: body.targetRoleId ?? null,
      content: (body.content ?? emptyResumeContent(user.name, user.email)) as object,
    },
  });
  res.status(201).json({ item: resumeDto(resume) });
}));
router.get("/api/v1/resumes/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  res.json({ item: resumeDto(await ownResume(userId, id(req))) });
}));
router.patch("/api/v1/resumes/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const body = parse(z.object({
    title: z.string().trim().min(1).max(200).optional(),
    kind: z.string().max(40).optional(),
    templateSlug: z.string().max(80).optional(),
    content: resumeContentSchema.optional(),
    revision: z.number().int().min(1),
  }), req.body);
  if (body.revision !== resume.revision) {
    throw new ConflictError("REVISION_CONFLICT",
      "Resume changed since you loaded it. Reload before saving; nothing was overwritten.");
  }
  const template = body.templateSlug
    ? await db.resumeTemplate.findUnique({ where: { slug: body.templateSlug } })
    : null;
  if (body.templateSlug && !template) {
    throw new ValidationError("INVALID_TEMPLATE", "Resume template does not exist.");
  }
  const updated = await db.resume.update({
    where: { id: resume.id },
    data: {
      ...(body.title ? { title: body.title } : {}),
      ...(body.kind ? { kind: body.kind } : {}),
      ...(body.templateSlug ? { templateSlug: body.templateSlug, templateId: template?.id } : {}),
      ...(body.content ? { content: body.content as object } : {}),
      revision: { increment: 1 },
    },
  });
  res.json({ item: resumeDto(updated) });
}));
router.delete("/api/v1/resumes/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  // Soft delete: previously submitted application snapshots are separate
  // records and are never modified by resume deletion.
  await db.resume.update({ where: { id: resume.id }, data: { status: "deleted" } });
  res.status(204).send();
}));
router.post("/api/v1/resumes/:id/duplicate", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const copy = await db.resume.create({
    data: {
      userId, title: `${resume.title} (copy)`, kind: resume.kind,
      templateSlug: resume.templateSlug, templateId: resume.templateId,
      targetRoleId: resume.targetRoleId, content: resume.content as object,
    },
  });
  res.status(201).json({ item: resumeDto(copy) });
}));
router.post("/api/v1/resumes/:id/archive", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const updated = await db.resume.update({
    where: { id: resume.id }, data: { status: "archived" },
  });
  res.json({ item: resumeDto(updated) });
}));
// Explicit profile import (preview + confirm share one builder).
async function importPreview(userId: string, sources: string[]) {
  const [profile, education, experience, certifications, links, portfolio,
    enrollments, evidence, completions] = await Promise.all([
    db.userProfile.findUnique({ where: { userId } }),
    db.educationRecord.findMany({ where: { userId }, orderBy: { position: "asc" } }),
    db.experienceRecord.findMany({ where: { userId }, orderBy: { position: "asc" } }),
    db.certificationRecord.findMany({ where: { userId }, orderBy: { position: "asc" } }),
    db.socialLink.findMany({ where: { userId }, orderBy: { position: "asc" } }),
    db.portfolio.findUnique({ where: { userId }, include: { skills: true } }),
    db.projectEnrollment.findMany({
      where: { userId }, include: { project: true },
    }),
    db.skillEvidence.findMany({
      where: { submission: { contributorId: userId } },
      include: { submission: { include: { task: true } } },
    }),
    db.academicCompletionRecord.findMany({
      where: { studentId: userId, status: "ISSUED" }, include: { cohort: true },
    }),
  ]);
  const want = (s: string) => sources.length === 0 || sources.includes(s);
  const sections: ResumeContent["sections"] = [];
  if (want("experience")) sections.push({
    key: "experience", title: "Work Experience", visible: true,
    entries: experience.map((e) => ({
      id: e.id, heading: e.title, subheading: e.organization, location: e.location,
      start: e.startDate ? e.startDate.toISOString().slice(0, 7) : "",
      end: e.current ? "Present" : e.endDate ? e.endDate.toISOString().slice(0, 7) : "",
      bullets: e.description ? [e.description] : [], url: e.url ?? "",
      sourceRef: `experience:${e.id}`,
    })),
  });
  if (want("projects")) sections.push({
    key: "projects", title: "Projects", visible: true,
    entries: enrollments.map((e) => ({
      id: e.id, heading: e.project.title, subheading: e.status, location: "",
      start: "", end: e.completedAt ? e.completedAt.toISOString().slice(0, 7) : "",
      bullets: [e.project.summary], url: e.repositoryUrl ?? e.deploymentUrl ?? "",
      sourceRef: `project:${e.projectId}`,
    })),
  });
  if (want("education")) sections.push({
    key: "education", title: "Education", visible: true,
    entries: [
      ...education.map((e) => ({
        id: e.id, heading: e.degree, subheading: e.institution, location: "",
        start: e.startYear ? String(e.startYear) : "",
        end: e.endYear ? String(e.endYear) : "",
        bullets: [e.fieldOfStudy, e.grade].filter(Boolean), url: e.url ?? "",
        sourceRef: `education:${e.id}`,
      })),
      ...completions.map((c) => ({
        id: c.id, heading: "Academic completion record", subheading: c.cohort.name,
        location: "", start: "", end: c.issuedAt.toISOString().slice(0, 7),
        bullets: ["Institution-issued completion record (B14). Not an accredited qualification and not B03 verified evidence."],
        url: "", sourceRef: `completion:${c.id}`,
      })),
    ],
  });
  if (want("certifications")) sections.push({
    key: "certifications", title: "Certifications", visible: true,
    entries: certifications.map((c) => ({
      id: c.id, heading: c.title, subheading: c.issuer, location: "",
      start: "", end: c.issuedAt ? c.issuedAt.toISOString().slice(0, 7) : "",
      bullets: [], url: c.credentialUrl ?? "", sourceRef: `certification:${c.id}`,
    })),
  });
  if (want("evidence")) sections.push({
    key: "evidence", title: "Verified Skill Evidence", visible: true,
    entries: evidence.map((e) => ({
      id: e.id,
      heading: e.submission.task?.title ?? "Reviewed project submission",
      subheading: e.shareRevoked ? "Revoked — do not claim as verified" : "Formally reviewed (B03)",
      location: "", start: "", end: e.createdAt.toISOString().slice(0, 7),
      bullets: [`Criteria passed: ${e.criteriaPassed}${e.criteriaTotal ? `/${e.criteriaTotal}` : ""}`],
      url: "", sourceRef: `evidence:${e.id}`, verified: !e.shareRevoked,
    })),
  });
  return {
    personal: {
      name: profile?.displayName ?? "", title: profile?.headline ?? "",
      email: profile?.showContactEmail ? profile.contactEmail ?? "" : "",
      phone: "", location: profile?.location ?? "",
      links: links.map((l) => l.url),
    },
    summary: profile?.summary ?? "",
    skills: (portfolio?.skills ?? []).map((s) => s.name),
    sections,
    provenanceNote:
      "Imported records keep source references and verification status. Revoked evidence is flagged and must not be claimed as verified. Nothing is fabricated.",
  };
}
router.post("/api/v1/resumes/:id/import-preview", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  await ownResume(userId, id(req));
  const body = parse(z.object({
    sources: z.array(z.enum(["profile", "education", "experience", "projects", "certifications", "evidence", "research", "completion"])).max(8).default([]),
  }), req.body ?? {});
  res.json({ item: await importPreview(userId, body.sources) });
}));
router.post("/api/v1/resumes/:id/import", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const body = parse(z.object({
    sources: z.array(z.string().max(40)).max(8).default([]),
    revision: z.number().int().min(1),
  }), req.body);
  if (body.revision !== resume.revision) {
    throw new ConflictError("REVISION_CONFLICT", "Resume changed since load; reload first.");
  }
  const preview = await importPreview(userId, body.sources);
  const current = resumeContentSchema.parse(resume.content);
  const merged: ResumeContent = {
    personal: {
      ...current.personal,
      name: current.personal.name || preview.personal.name,
      title: current.personal.title || preview.personal.title,
      location: current.personal.location || preview.personal.location,
      links: [...new Set([...current.personal.links, ...preview.personal.links])],
    },
    summary: current.summary || preview.summary,
    skills: [...new Set([...current.skills, ...preview.skills])],
    sections: preview.sections.length ? preview.sections : current.sections,
  };
  const updated = await db.resume.update({
    where: { id: resume.id },
    data: { content: merged as object, revision: { increment: 1 } },
  });
  res.json({ item: resumeDto(updated) });
}));
router.get("/api/v1/resumes/:id/versions", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const items = await db.resumeVersion.findMany({
    where: { resumeId: resume.id }, orderBy: { versionNumber: "desc" },
  });
  res.json({
    items: items.map((v) => ({
      id: v.id, versionNumber: v.versionNumber, label: v.label,
      templateSlug: v.templateSlug, content: v.contentSnapshot,
      createdAt: iso(v.createdAt), immutable: true,
    })),
  });
}));
router.post("/api/v1/resumes/:id/versions", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const body = parse(z.object({ label: z.string().max(160).optional() }), req.body ?? {});
  const latest = await db.resumeVersion.findFirst({
    where: { resumeId: resume.id }, orderBy: { versionNumber: "desc" },
  });
  const version = await db.resumeVersion.create({
    data: {
      resumeId: resume.id, versionNumber: (latest?.versionNumber ?? 0) + 1,
      label: body.label ?? "", contentSnapshot: resume.content as object,
      templateSlug: resume.templateSlug,
    },
  });
  const content = resumeContentSchema.parse(resume.content);
  if (content.summary.length >= 40 && content.skills.length >= 3) {
    await awardMilestone(userId, "resume_completed", null, resume.id);
  }
  res.status(201).json({
    item: {
      id: version.id, versionNumber: version.versionNumber, label: version.label,
      createdAt: iso(version.createdAt), immutable: true,
    },
  });
}));
router.post("/api/v1/resumes/:id/versions/:versionId/restore", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const version = await db.resumeVersion.findFirst({
    where: { id: id(req, "versionId"), resumeId: resume.id },
  });
  if (!version) throw new NotFoundError("VERSION_NOT_FOUND", "Resume version not found.");
  const updated = await db.resume.update({
    where: { id: resume.id },
    data: {
      content: version.contentSnapshot as object,
      templateSlug: version.templateSlug,
      revision: { increment: 1 },
    },
  });
  res.json({ item: resumeDto(updated), note: "Restored into a new draft revision; the historical version is unchanged." });
}));
async function jobKeywords(jobId?: string, jobDescription?: string) {
  if (jobId) {
    const job = await db.job.findFirst({
      where: { id: jobId, status: "PUBLISHED" },
      include: { skills: true, organization: true },
    });
    if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Published job not found.");
    return {
      job,
      keywords: job.skills.map((s) => s.name),
    };
  }
  const words = (jobDescription ?? "").match(/[A-Za-z][A-Za-z+#.]{2,}/g) ?? [];
  const known = await db.skill.findMany({ select: { name: true } });
  const lower = new Set(words.map((w) => w.toLowerCase()));
  return {
    job: null,
    keywords: known.map((s) => s.name).filter((n) => lower.has(n.toLowerCase())),
  };
}
router.post("/api/v1/resumes/:id/analyze", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const body = parse(z.object({
    jobId: z.string().max(64).optional(),
    jobDescription: z.string().max(20000).optional(),
  }), req.body ?? {});
  const content = resumeContentSchema.parse(resume.content);
  const { keywords } = await jobKeywords(body.jobId, body.jobDescription);
  const findings = analyzeResumeQuality(content);
  const ats = analyzeAts(content, resume.templateSlug, keywords);
  const analysis = await db.resumeAnalysis.create({
    data: {
      resumeId: resume.id, userId, jobId: body.jobId ?? null,
      methodologyVersion: ats.methodologyVersion,
      findings: findings as object, ats: ats as object,
    },
  });
  res.json({
    item: {
      id: analysis.id, findings, ats,
      methodologyVersion: ats.methodologyVersion,
      calculatedAt: iso(analysis.calculatedAt),
    },
  });
}));
router.get("/api/v1/resumes/:id/analyses", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const items = await db.resumeAnalysis.findMany({
    where: { resumeId: resume.id, userId },
    orderBy: { calculatedAt: "desc" }, take: 20,
  });
  res.json({ items });
}));
router.post("/api/v1/resumes/:id/tailor", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const body = parse(z.object({
    jobId: z.string().max(64).optional(),
    jobDescription: z.string().max(20000).optional(),
  }), req.body ?? {});
  const { job, keywords } = await jobKeywords(body.jobId, body.jobDescription);
  const content = resumeContentSchema.parse(resume.content);
  const have = new Set(content.skills.map(normalizeSkill));
  const missing = keywords.filter((k) => !have.has(normalizeSkill(k)));
  // Tailored copy: relevant skills first, original preserved, no
  // keyword stuffing / hidden text / fabricated qualifications.
  const tailored: ResumeContent = {
    ...content,
    skills: [...content.skills].sort((a, b) =>
      Number(keywords.some((k) => normalizeSkill(k) === normalizeSkill(b))) -
      Number(keywords.some((k) => normalizeSkill(k) === normalizeSkill(a)))),
  };
  const copy = await db.resume.create({
    data: {
      userId,
      title: `${resume.title} — tailored${job ? ` for ${job.title}` : ""}`,
      kind: "job-specific", templateSlug: resume.templateSlug,
      templateId: resume.templateId, targetRoleId: resume.targetRoleId,
      targetJobId: job?.id ?? null, content: tailored as object,
    },
  });
  res.status(201).json({
    item: resumeDto(copy),
    comparison: {
      jobTitle: job?.title ?? null, keywords,
      present: keywords.filter((k) => have.has(normalizeSkill(k))),
      missing,
      note: "Missing skills are listed for honest preparation. They were NOT added to the resume. No application was submitted.",
    },
  });
}));

// ---------- exports (private, streamed, receipt recorded) ----------
async function sendExport(
  req: Request, res: Response,
  opts: {
    userId: string; kind: string; documentId: string; versionId?: string;
    format: "pdf" | "text" | "json"; pageSize: "A4" | "LETTER";
    title: string; text: string; blocks: { heading?: string; lines: string[] }[];
    json: unknown;
  },
) {
  let bytes: Buffer;
  let mime: string;
  let ext: string;
  if (opts.format === "pdf") {
    bytes = Buffer.from(await renderPdf(opts.title, opts.blocks, opts.pageSize));
    mime = "application/pdf"; ext = "pdf";
  } else if (opts.format === "json") {
    bytes = Buffer.from(JSON.stringify(opts.json, null, 2));
    mime = "application/json"; ext = "json";
  } else {
    bytes = Buffer.from(opts.text);
    mime = "text/plain; charset=utf-8"; ext = "txt";
  }
  const safeName = (opts.title.replace(/[^A-Za-z0-9 _-]+/g, "").trim() || "document")
    .replace(/\s+/g, "-").slice(0, 80);
  const fileName = `${safeName}.${ext}`;
  await db.careerDocumentExport.create({
    data: {
      userId: opts.userId, documentKind: opts.kind, documentId: opts.documentId,
      versionId: opts.versionId ?? null, format: opts.format,
      pageSize: opts.pageSize, fileName, sizeBytes: bytes.length,
      expiresAt: new Date(Date.now() + 24 * 3600_000),
    },
  });
  await recordCareerActivity(opts.userId, "document_exported", opts.documentId,
    `Exported ${opts.kind} (${opts.format})`);
  res.setHeader("Content-Type", mime);
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.send(bytes);
}
const exportSchema = z.object({
  format: z.enum(["pdf", "text", "json"]).default("pdf"),
  pageSize: z.enum(["A4", "LETTER"]).default("A4"),
  versionId: z.string().max(64).optional(),
});
router.post("/api/v1/resumes/:id/export", requireAuth, exportLimit, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const resume = await ownResume(userId, id(req));
  const body = parse(exportSchema, req.body ?? {});
  let content = resumeContentSchema.parse(resume.content);
  if (body.versionId) {
    const version = await db.resumeVersion.findFirst({
      where: { id: body.versionId, resumeId: resume.id },
    });
    if (!version) throw new NotFoundError("VERSION_NOT_FOUND", "Resume version not found.");
    content = resumeContentSchema.parse(version.contentSnapshot);
  }
  await sendExport(req, res, {
    userId, kind: "resume", documentId: resume.id, versionId: body.versionId,
    format: body.format, pageSize: body.pageSize, title: resume.title,
    text: resumeToText(content), blocks: resumePdfBlocks(content),
    json: { title: resume.title, templateSlug: resume.templateSlug, content },
  });
}));
router.get("/api/v1/career/exports/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const row = await db.careerDocumentExport.findFirst({ where: { id: id(req), userId } });
  if (!row) throw new NotFoundError("EXPORT_NOT_FOUND", "Export not found.");
  const { storageReference: _s, ...safe } = row;
  res.json({ item: { ...safe, expired: row.expiresAt ? row.expiresAt < new Date() : false } });
}));
router.get("/api/v1/career/exports/:id/download", ...auth, asyncHandler(async (req, _res) => {
  const userId = requireFullAccount(req);
  const row = await db.careerDocumentExport.findFirst({ where: { id: id(req), userId } });
  if (!row) throw new NotFoundError("EXPORT_NOT_FOUND", "Export not found.");
  if (row.expiresAt && row.expiresAt < new Date()) {
    throw new ForbiddenError("EXPORT_EXPIRED", "This export has expired. Generate a fresh export.");
  }
  // Exports are streamed at generation (no permanent public URL); the
  // receipt endpoint tells the client to re-export deterministically.
  throw new UnavailableError("EXPORT_STREAMED",
    "Exports are generated on demand and streamed privately. Re-run the export to download again.");
}));

// ---------- cover letters + summary ----------
const coverCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  jobId: z.string().max(64).nullable().optional(),
  company: z.string().max(200).optional(),
  position: z.string().max(200).optional(),
  content: coverLetterSchema.optional(),
  useTemplate: z.boolean().optional(),
});
async function ownCover(userId: string, coverId: string) {
  const row = await db.coverLetter.findFirst({ where: { id: coverId, userId } });
  if (!row) throw new NotFoundError("COVER_LETTER_NOT_FOUND", "Cover letter not found.");
  return row;
}
const coverDto = (c: Awaited<ReturnType<typeof ownCover>>) => ({
  id: c.id, title: c.title, jobId: c.jobId, company: c.company,
  position: c.position, content: c.content, status: c.status,
  revision: c.revision, createdAt: iso(c.createdAt), updatedAt: iso(c.updatedAt),
  visibility: "private",
});
router.get("/api/v1/users/me/cover-letters", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await db.coverLetter.findMany({
    where: { userId, status: { not: "deleted" } }, orderBy: { updatedAt: "desc" },
  });
  res.json({ items: items.map(coverDto) });
}));
router.post("/api/v1/cover-letters", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(coverCreateSchema, req.body);
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const aggregated = await aggregatedSkills(userId);
  const content = body.content ?? coverLetterTemplate({
    name: user.name, position: body.position, company: body.company,
    skills: aggregated.slice(0, 4).map((s) => s.skillName),
  });
  const row = await db.coverLetter.create({
    data: {
      userId, title: body.title, jobId: body.jobId ?? null,
      company: body.company ?? "", position: body.position ?? "",
      content: content as object,
    },
  });
  res.status(201).json({ item: coverDto(row) });
}));
router.get("/api/v1/cover-letters/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  res.json({ item: coverDto(await ownCover(userId, id(req))) });
}));
router.patch("/api/v1/cover-letters/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const row = await ownCover(userId, id(req));
  const body = parse(coverCreateSchema.partial().extend({
    revision: z.number().int().min(1),
  }), req.body);
  if (body.revision !== row.revision) {
    throw new ConflictError("REVISION_CONFLICT", "Cover letter changed since load; reload first.");
  }
  const updated = await db.coverLetter.update({
    where: { id: row.id },
    data: {
      ...(body.title ? { title: body.title } : {}),
      ...(body.company !== undefined ? { company: body.company } : {}),
      ...(body.position !== undefined ? { position: body.position } : {}),
      ...(body.content ? { content: body.content as object } : {}),
      revision: { increment: 1 },
    },
  });
  res.json({ item: coverDto(updated) });
}));
router.delete("/api/v1/cover-letters/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const row = await ownCover(userId, id(req));
  await db.coverLetter.update({ where: { id: row.id }, data: { status: "deleted" } });
  res.status(204).send();
}));
router.post("/api/v1/cover-letters/:id/versions", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const row = await ownCover(userId, id(req));
  const latest = await db.coverLetterVersion.findFirst({
    where: { coverLetterId: row.id }, orderBy: { versionNumber: "desc" },
  });
  const version = await db.coverLetterVersion.create({
    data: {
      coverLetterId: row.id, versionNumber: (latest?.versionNumber ?? 0) + 1,
      contentSnapshot: row.content as object,
    },
  });
  res.status(201).json({ item: { id: version.id, versionNumber: version.versionNumber } });
}));
router.post("/api/v1/cover-letters/:id/export", requireAuth, exportLimit, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const row = await ownCover(userId, id(req));
  const body = parse(exportSchema, req.body ?? {});
  const content = coverLetterSchema.parse(row.content);
  const text = coverLetterToText(content, row.company, row.position);
  await sendExport(req, res, {
    userId, kind: "cover-letter", documentId: row.id,
    format: body.format, pageSize: body.pageSize, title: row.title,
    text, blocks: [{ heading: row.title, lines: text.split("\n") }],
    json: { title: row.title, company: row.company, position: row.position, content },
  });
}));
router.post("/api/v1/career/summary/generate", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(z.object({
    kind: z.enum(["fresher", "student", "career-switcher", "experienced", "role-specific"]).default("fresher"),
    roleTitle: z.string().max(160).optional(),
  }), req.body ?? {});
  const [user, aggregated, projects] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId } }),
    aggregatedSkills(userId),
    db.projectEnrollment.count({
      where: { userId, OR: [{ status: "completed" }, { status: "verified" }] },
    }),
  ]);
  res.json({
    item: {
      summary: summaryTemplate(body.kind, {
        name: user.name, roleTitle: body.roleTitle,
        skills: aggregated.map((s) => s.skillName), projectCount: projects,
      }),
      deterministic: true,
      note: "Template built only from your records. It never claims years of experience or achievements you do not have. Review before saving.",
    },
  });
}));

// ---------- documents library / portfolio / evidence ----------
router.get("/api/v1/users/me/career/documents", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const q = parse(z.object({ q: z.string().max(120).optional() }).passthrough(), req.query);
  const [resumes, letters, exports_, appDocs] = await Promise.all([
    db.resume.findMany({ where: { userId, status: { not: "deleted" } } }),
    db.coverLetter.findMany({ where: { userId, status: { not: "deleted" } } }),
    db.careerDocumentExport.findMany({
      where: { userId }, orderBy: { createdAt: "desc" }, take: 50,
    }),
    db.applicationDocument.findMany({ where: { ownerId: userId }, take: 50 }),
  ]);
  const items = [
    ...resumes.map((r) => ({ kind: "resume", id: r.id, title: r.title, status: r.status, updatedAt: iso(r.updatedAt) })),
    ...letters.map((c) => ({ kind: "cover-letter", id: c.id, title: c.title, status: c.status, updatedAt: iso(c.updatedAt) })),
    ...exports_.map((e) => ({ kind: "export", id: e.id, title: e.fileName, status: e.status, updatedAt: iso(e.createdAt) })),
    ...appDocs.map((d) => ({ kind: "application-document", id: d.id, title: d.fileName, status: "submitted-snapshot", updatedAt: iso(d.updatedAt) })),
  ].filter((i) => !q.q || i.title.toLowerCase().includes(q.q.toLowerCase()));
  res.json({
    items,
    note: "Private library. Uploaded documents remain production-gated until object storage + malware scanning exist; generated exports stream privately.",
  });
}));
router.get("/api/v1/users/me/career/portfolio", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const [portfolio, profile, evidence, aggregated] = await Promise.all([
    db.portfolio.findUnique({ where: { userId } }),
    db.userProfile.findUnique({ where: { userId } }),
    db.skillEvidence.findMany({
      where: { submission: { contributorId: userId } },
      orderBy: { createdAt: "desc" },
    }),
    aggregatedSkills(userId),
  ]);
  res.json({
    item: {
      portfolioStatus: portfolio?.status ?? "not-created",
      handle: profile?.handle ?? null,
      evidence: evidence.map((e) => ({
        id: e.id, criteriaPassed: e.criteriaPassed, criteriaTotal: e.criteriaTotal,
        visibility: e.visibility, revoked: e.shareRevoked,
        status: e.shareRevoked ? "revoked" : "verified",
        createdAt: iso(e.createdAt),
      })),
      skills: aggregated,
      actions: [
        { label: "Open portfolio editor", href: "/portfolio" },
        { label: "Preview public portfolio", href: profile?.handle ? `/p/${profile.handle}` : "/portfolio" },
      ],
      note: "B04 portfolio is reused; B15 never publishes private career information automatically. Grades and self-reported skills are not verified evidence.",
    },
  });
}));

// ---------- job matching ----------
async function jobMatches(userId: string, limit = 20) {
  const [profile, aggregated, jobs] = await Promise.all([
    getOrCreateProfile(userId),
    aggregatedSkills(userId),
    db.job.findMany({
      where: { status: "PUBLISHED" },
      include: { skills: true, organization: true },
      orderBy: { publishedAt: "desc" }, take: 100,
    }),
  ]);
  return jobs.map((job) => {
    const required = job.skills.filter((s) => s.kind === "required").map((s) => s.name);
    const preferred = job.skills.filter((s) => s.kind !== "required").map((s) => s.name);
    const match = matchJob(
      {
        requiredSkills: required, preferredSkills: preferred,
        experienceMinYears: job.experienceMinYears,
        employmentType: job.employmentType, workplaceType: job.workplaceType,
        location: job.location,
      },
      aggregated,
      {
        employmentTypes: profile.employmentTypes, workModes: profile.workModes,
        locations: profile.locations, experienceYears: null,
      },
    );
    return {
      jobId: job.id, title: job.title, company: job.organization.name,
      location: job.location, workplaceType: job.workplaceType,
      employmentType: job.employmentType, isDemo: job.isDemo,
      href: `/jobs/${job.id}`, ...match,
    };
  }).sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
}
router.get("/api/v1/users/me/career/job-recommendations", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  res.json({
    items: await jobMatches(userId),
    note: "Candidate-facing relevance only. No automated rejection, no hiring probability, no protected characteristics.",
  });
}));
router.get("/api/v1/career/goals/:id/job-matches", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  await ownGoal(userId, id(req));
  res.json({ items: await jobMatches(userId) });
}));
router.get("/api/v1/jobs/:id/career-match", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const matches = await jobMatches(userId, 100);
  const hit = matches.find((m) => m.jobId === id(req));
  if (!hit) throw new NotFoundError("JOB_NOT_FOUND", "Published job not found.");
  res.json({ item: hit });
}));

// ---------- interview preparation / behavioral ----------
router.get("/api/v1/users/me/career/interview-prep", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const progress = await db.interviewPrepProgress.findMany({ where: { userId } });
  const byCat = new Map(progress.map((p) => [p.category, p]));
  const resources = await db.resource.findMany({
    where: { visibility: "public" }, take: 30,
    select: { id: true, title: true, type: true, url: true, tags: true },
  });
  res.json({
    item: {
      categories: INTERVIEW_CATEGORIES.map((category) => ({
        category,
        status: byCat.get(category)?.status ?? "todo",
        selfAssessment: byCat.get(category)?.selfAssessment ?? null,
        resources: resources.filter((r) =>
          r.tags.some((t) => category.toLowerCase().includes(t.toLowerCase()))).slice(0, 3),
      })),
      boundary: "Checklist + self-assessment only. Real interview sessions and coding assessment results arrive with B16 (P40) and are never simulated as real records.",
    },
  });
}));
router.patch("/api/v1/users/me/career/interview-prep", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(z.object({
    category: z.enum(INTERVIEW_CATEGORIES),
    status: z.enum(["todo", "in_progress", "completed"]).optional(),
    selfAssessment: z.number().int().min(1).max(5).nullable().optional(),
  }), req.body);
  const row = await db.interviewPrepProgress.upsert({
    where: { userId_category: { userId, category: body.category } },
    update: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.selfAssessment !== undefined ? { selfAssessment: body.selfAssessment } : {}),
    },
    create: {
      userId, category: body.category, status: body.status ?? "todo",
      selfAssessment: body.selfAssessment ?? null,
    },
  });
  await evaluateMilestones(userId);
  res.json({ item: row });
}));
const behavioralSchema = z.object({
  question: z.string().trim().min(2).max(500),
  situation: z.string().max(4000).optional(),
  task: z.string().max(4000).optional(),
  action: z.string().max(4000).optional(),
  result: z.string().max(4000).optional(),
});
router.get("/api/v1/users/me/career/behavioral-notes", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await db.behavioralNote.findMany({
    where: { userId }, orderBy: { updatedAt: "desc" },
  });
  res.json({ items, visibility: "private" });
}));
router.post("/api/v1/users/me/career/behavioral-notes", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(behavioralSchema, req.body);
  const row = await db.behavioralNote.create({
    data: {
      userId, question: body.question, situation: body.situation ?? "",
      task: body.task ?? "", action: body.action ?? "", result: body.result ?? "",
    },
  });
  res.status(201).json({ item: row });
}));
router.patch("/api/v1/career/behavioral-notes/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const existing = await db.behavioralNote.findFirst({ where: { id: id(req), userId } });
  if (!existing) throw new NotFoundError("NOTE_NOT_FOUND", "Behavioral note not found.");
  const body = parse(behavioralSchema.partial().extend({
    revision: z.number().int().min(1),
  }), req.body);
  if (body.revision !== existing.revision) {
    throw new ConflictError("REVISION_CONFLICT", "Note changed since load; reload first.");
  }
  const { revision: _r, ...data } = body;
  const row = await db.behavioralNote.update({
    where: { id: existing.id }, data: { ...data, revision: { increment: 1 } },
  });
  res.json({ item: row });
}));
router.delete("/api/v1/career/behavioral-notes/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const deleted = await db.behavioralNote.deleteMany({ where: { id: id(req), userId } });
  if (!deleted.count) throw new NotFoundError("NOTE_NOT_FOUND", "Behavioral note not found.");
  res.status(204).send();
}));

// ---------- overview / analytics / activity / milestones ----------
router.get("/api/v1/users/me/career/overview", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const [profile, goal, tasks, resumes, letters, portfolio, savedJobs,
    applications, milestones] = await Promise.all([
    getOrCreateProfile(userId),
    db.careerGoal.findFirst({
      where: { userId, isPrimary: true, status: { in: ["ACTIVE", "PAUSED"] } },
      include: { role: true },
    }),
    db.careerTask.findMany({ where: { userId }, orderBy: { dueAt: "asc" } }),
    db.resume.count({ where: { userId, status: "active" } }),
    db.coverLetter.count({ where: { userId, status: "active" } }),
    db.portfolio.findUnique({ where: { userId }, select: { status: true } }),
    db.savedJob.count({ where: { userId } }),
    db.jobApplication.count({ where: { candidateId: userId, submittedAt: { not: null } } }),
    evaluateMilestones(userId),
  ]);
  let readiness = null;
  let skillCoverage = null;
  let roadmapProgress = { done: 0, total: 0 };
  if (goal) {
    const r = await readinessForGoal(userId, goal.id, goal.roleId);
    readiness = r.readiness;
    const required = r.gaps.filter((g) => g.importance === "required");
    skillCoverage = {
      satisfied: required.filter((g) => g.classification === "SATISFIED").length,
      total: required.length,
      missing: required.filter((g) => g.classification !== "SATISFIED").map((g) => g.skillName),
    };
    const plan = await db.careerPlan.findFirst({
      where: { goalId: goal.id, status: "active" },
      include: { items: { select: { status: true } } },
    });
    if (plan) {
      roadmapProgress = {
        done: plan.items.filter((i) => i.status === "completed").length,
        total: plan.items.length,
      };
    }
  }
  res.json({
    item: {
      profile,
      activeGoal: goal ? {
        id: goal.id, roleId: goal.roleId, roleTitle: goal.role.title,
        targetDate: iso(goal.targetDate), status: goal.status,
        planDays: goal.targetDate
          ? Math.max(0, Math.ceil((goal.targetDate.getTime() - Date.now()) / 86400_000))
          : null,
      } : null,
      readiness, skillCoverage, roadmapProgress,
      resumeStatus: resumes ? `${resumes} active resume(s)` : "No resume yet",
      portfolioStatus: portfolio?.status ?? "not-created",
      savedJobs, submittedApplications: applications,
      milestones: milestones.map((m) => ({
        code: m.code, title: m.title, completedAt: iso(m.completedAt),
      })),
      upcomingTasks: tasks.filter((t) => t.status !== "completed").slice(0, 10).map(taskDto),
      counts: {
        resumes, coverLetters: letters,
        tasksDone: tasks.filter((t) => t.status === "completed").length,
        tasksTotal: tasks.length,
      },
      note: "All figures come from your actual AptiVerse records. No career-growth or salary projections are fabricated.",
    },
  });
}));
router.get("/api/v1/users/me/career/analytics", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const since = new Date(Date.now() - 28 * 86400_000);
  const [activity, snapshots, milestones, tasks] = await Promise.all([
    db.learningActivity.findMany({
      where: { userId, occurredAt: { gte: since } },
      select: { occurredAt: true, type: true },
    }),
    db.careerReadinessSnapshot.findMany({
      where: { userId }, orderBy: { calculatedAt: "asc" }, take: 50,
    }),
    evaluateMilestones(userId),
    db.careerTask.findMany({ where: { userId }, select: { area: true, status: true } }),
  ]);
  const byDay = new Map<string, number>();
  for (const a of activity) {
    const day = a.occurredAt.toISOString().slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  const tasksByArea: Record<string, { done: number; total: number }> = {};
  for (const t of tasks) {
    tasksByArea[t.area] ??= { done: 0, total: 0 };
    tasksByArea[t.area].total += 1;
    if (t.status === "completed") tasksByArea[t.area].done += 1;
  }
  res.json({
    item: {
      activity: [...byDay.entries()].sort().map(([day, count]) => ({ day, count })),
      readinessHistory: snapshots.map((s) => ({
        at: iso(s.calculatedAt), score: s.score, label: READINESS_LABEL,
      })),
      milestones: milestones.map((m) => ({
        code: m.code, title: m.title, completedAt: iso(m.completedAt),
      })),
      tasksByArea,
    },
  });
}));
router.get("/api/v1/users/me/career/activity", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await db.learningActivity.findMany({
    where: { userId, type: { startsWith: "career." } },
    orderBy: { occurredAt: "desc" }, take: 100,
  });
  res.json({
    items: items.map((a) => ({
      id: a.id, type: a.type, title: a.title, occurredAt: iso(a.occurredAt),
    })),
  });
}));
router.get("/api/v1/users/me/career/milestones", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await evaluateMilestones(userId);
  res.json({
    items: items.map((m) => ({
      code: m.code, title: m.title, criteria: m.criteria,
      completedAt: iso(m.completedAt),
    })),
  });
}));

// ---------- mentorship sharing (explicit, revocable) ----------
router.post("/api/v1/career/shares", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(z.object({
    granteeEmail: z.string().email().max(200),
    resumeId: z.string().max(64).optional(),
    coverLetterId: z.string().max(64).optional(),
  }).refine((b) => Boolean(b.resumeId) !== Boolean(b.coverLetterId),
    "Share exactly one document."), req.body);
  if (body.resumeId) await ownResume(userId, body.resumeId);
  if (body.coverLetterId) await ownCover(userId, body.coverLetterId);
  const grantee = await db.user.findUnique({ where: { email: body.granteeEmail } });
  if (!grantee || grantee.id === userId) {
    throw new ValidationError("INVALID_GRANTEE",
      "Mentor must be an existing AptiVerse account other than your own.");
  }
  // Mentor relationship: shared institution cohort staff OR explicit
  // owner consent recorded here. No mentor is claimed to exist beyond
  // this explicit grant.
  const share = await db.careerDocumentShare.create({
    data: {
      ownerId: userId, granteeId: grantee.id,
      resumeId: body.resumeId ?? null, coverLetterId: body.coverLetterId ?? null,
    },
  });
  await db.$transaction(async (tx) => {
    const { notify } = await import("../admin/shared.js");
    await notify(tx, grantee.id, "career_share",
      "A career document was shared with you for mentor feedback.",
      "/career", `career-share:${share.id}`);
  }).catch(() => undefined);
  await auditStandalone({
    actorId: userId, action: "career.document.shared",
    targetType: "career_share", targetId: share.id,
    metadata: { granteeId: grantee.id },
  }).catch(() => undefined);
  res.status(201).json({ item: { id: share.id, status: share.status, scope: share.scope } });
}));
router.get("/api/v1/users/me/career/shares", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const [made, received] = await Promise.all([
    db.careerDocumentShare.findMany({
      where: { ownerId: userId }, orderBy: { createdAt: "desc" },
      include: { grantee: { select: { name: true, email: true } } },
    }),
    db.careerDocumentShare.findMany({
      where: { granteeId: userId, status: "active" },
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { name: true } },
        resume: { select: { id: true, title: true, content: true } },
        coverLetter: { select: { id: true, title: true, content: true } },
      },
    }),
  ]);
  res.json({
    item: {
      sharedByMe: made.map((s) => ({
        id: s.id, grantee: s.grantee.name, status: s.status,
        resumeId: s.resumeId, coverLetterId: s.coverLetterId,
        feedback: s.feedback, createdAt: iso(s.createdAt),
      })),
      sharedWithMe: received.map((s) => ({
        id: s.id, owner: s.owner.name, feedback: s.feedback,
        resume: s.resume, coverLetter: s.coverLetter,
        createdAt: iso(s.createdAt),
      })),
    },
  });
}));
router.post("/api/v1/career/shares/:id/feedback", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = parse(z.object({ feedback: z.string().trim().min(1).max(4000) }), req.body);
  const share = await db.careerDocumentShare.findFirst({
    where: { id: id(req), granteeId: userId, status: "active" },
  });
  if (!share) throw new NotFoundError("SHARE_NOT_FOUND", "Active share not found.");
  const updated = await db.careerDocumentShare.update({
    where: { id: share.id }, data: { feedback: body.feedback },
  });
  await db.$transaction(async (tx) => {
    const { notify } = await import("../admin/shared.js");
    await notify(tx, share.ownerId, "career_mentor_feedback",
      "Your mentor left feedback on a shared career document.",
      "/career", `career-feedback:${share.id}:${Date.now()}`);
  }).catch(() => undefined);
  res.json({ item: { id: updated.id, feedback: updated.feedback } });
}));
router.delete("/api/v1/career/shares/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const revoked = await db.careerDocumentShare.updateMany({
    where: { id: id(req), ownerId: userId, status: "active" },
    data: { status: "revoked", revokedAt: new Date() },
  });
  if (!revoked.count) throw new NotFoundError("SHARE_NOT_FOUND", "Active share not found.");
  res.status(204).send();
}));

// ---------- institution career development (B14, tenant-scoped) ----------
router.get("/api/v1/users/me/career/institution", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const profile = await getOrCreateProfile(userId);
  const memberships = await db.cohortMembership.findMany({
    where: { userId, status: "ACTIVE" },
    include: { cohort: { include: { organization: true } } },
  });
  const completions = await db.academicCompletionRecord.findMany({
    where: { studentId: userId }, include: { cohort: true },
  });
  res.json({
    item: {
      shareWithInstitution: profile.shareWithInstitution,
      cohorts: memberships.map((m) => ({
        cohortId: m.cohortId, cohortName: m.cohort.name,
        organizationId: m.cohort.organizationId,
        organizationName: m.cohort.organization.name, role: m.role,
      })),
      completionRecords: completions.map((c) => ({
        id: c.id, cohortName: c.cohort.name, status: c.status,
        issuedAt: iso(c.issuedAt),
      })),
      note: "Personal career goals and documents stay owned by you. Institutions see only explicitly shared preparation progress; there is no public student ranking and no unrestricted access to resumes or job applications.",
    },
  });
}));
router.get("/api/v1/institutions/:orgId/career-analytics", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const orgId = id(req, "orgId");
  const staff = await db.institutionRoleAssignment.findFirst({
    where: {
      organizationId: orgId, userId, status: "ACTIVE",
      role: { in: ["INSTITUTION_OWNER", "INSTITUTION_ADMIN", "ACADEMIC_DIRECTOR", "PROGRAM_COORDINATOR", "MENTOR"] },
    },
  });
  if (!staff) {
    throw new ForbiddenError("FORBIDDEN",
      "Institution career analytics require an authorised institution role.");
  }
  const members = await db.cohortMembership.findMany({
    where: { status: "ACTIVE", cohort: { organizationId: orgId } },
    select: { userId: true },
  });
  const studentIds = [...new Set(members.map((m) => m.userId))];
  const sharing = await db.careerProfile.findMany({
    where: { userId: { in: studentIds }, shareWithInstitution: true },
    select: { userId: true },
  });
  const sharingIds = sharing.map((s) => s.userId);
  const [goals, milestones] = await Promise.all([
    db.careerGoal.count({ where: { userId: { in: sharingIds }, status: "ACTIVE" } }),
    db.careerMilestone.count({ where: { userId: { in: sharingIds } } }),
  ]);
  res.json({
    item: {
      organizationId: orgId,
      cohortMembers: studentIds.length,
      explicitlySharing: sharingIds.length,
      activeCareerGoalsAmongSharing: goals,
      milestonesAmongSharing: milestones,
      note: "Aggregate only, and only over students who explicitly opted to share. No individual resumes, applications, or rankings are exposed.",
    },
  });
}));
