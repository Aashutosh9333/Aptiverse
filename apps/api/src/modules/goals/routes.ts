import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { NotFoundError, ValidationError } from "../../shared/errors.js";

// B01 learning goals: owner-scoped CRUD. Progress is computed server-side
// from LearningActivity since periodStart — clients never send a %.

export const router = Router();

export const GOAL_METRICS = [
  "lessons",
  "activities",
  "quizzes",
  "contributions",
  "learning_time",
] as const;
export type GoalMetric = (typeof GOAL_METRICS)[number];

const METRIC_ACTIVITY_TYPES: Record<GoalMetric, string[] | null> = {
  lessons: ["lesson_completed"],
  activities: null, // all types
  quizzes: ["quiz_attempted"],
  contributions: ["task_claimed", "submission_revision", "project_submitted"],
  learning_time: null, // measured duration sum (hours)
};

interface GoalRow {
  id: string;
  title: string;
  description: string | null;
  metricType: string;
  targetValue: number;
  periodStart: Date;
  targetDate: Date | null;
  status: string;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function goalProgress(userId: string, goal: GoalRow) {
  const metric = goal.metricType as GoalMetric;
  let current: number | null;
  let available = true;
  if (metric === "learning_time") {
    const agg = await db.learningActivity.aggregate({
      where: {
        userId,
        occurredAt: { gte: goal.periodStart },
        durationKind: "measured",
        durationSeconds: { not: null },
      },
      _sum: { durationSeconds: true },
      _count: { _all: true },
    });
    available = agg._count._all > 0;
    current = available ? (agg._sum.durationSeconds ?? 0) / 3600 : null;
  } else {
    const types = METRIC_ACTIVITY_TYPES[metric];
    current = await db.learningActivity.count({
      where: {
        userId,
        occurredAt: { gte: goal.periodStart },
        ...(types ? { type: { in: types } } : {}),
      },
    });
  }
  const pct =
    current === null
      ? null
      : Math.min(100, Math.round((current / goal.targetValue) * 100));
  const derivedStatus =
    goal.status === "archived"
      ? "archived"
      : pct !== null && pct >= 100
        ? "completed"
        : goal.targetDate && goal.targetDate.getTime() < Date.now()
          ? "overdue"
          : "active";
  return {
    ...goal,
    progress: {
      metricType: metric,
      current,
      target: goal.targetValue,
      pct,
      available,
      derivedStatus,
      note:
        metric === "learning_time" && !available
          ? "Learning time is not tracked yet, so progress is unavailable rather than estimated."
          : undefined,
    },
  };
}

async function withProgress(userId: string, goals: GoalRow[]) {
  return Promise.all(goals.map((g) => goalProgress(userId, g)));
}

const goalCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(500).optional(),
  metricType: z.enum(GOAL_METRICS).optional().default("lessons"),
  targetValue: z.number().positive().max(100_000),
  targetDate: z.string().datetime({ offset: true }).optional().nullable(),
});

const goalPatchSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  metricType: z.enum(GOAL_METRICS).optional(),
  targetValue: z.number().positive().max(100_000).optional(),
  targetDate: z.string().datetime({ offset: true }).optional().nullable(),
  status: z.enum(["active", "completed", "archived"]).optional(),
});

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError("INVALID_GOAL", "Invalid learning goal.", {
      issues: result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }
  return result.data;
}

router.get(
  "/api/v1/goals",
  requireAuth,
  asyncHandler(async (req, res) => {
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    if (status && !["active", "completed", "archived"].includes(status)) {
      throw new ValidationError("INVALID_GOAL", "Unknown goal status filter.");
    }
    const goals = await db.learningGoal.findMany({
      where: { userId: req.user!.id, ...(status ? { status } : {}) },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ items: await withProgress(req.user!.id, goals) });
  }),
);

router.post(
  "/api/v1/goals",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(goalCreateSchema, req.body);
    const goal = await db.learningGoal.create({
      data: {
        userId: req.user!.id,
        title: body.title,
        description: body.description ?? null,
        metricType: body.metricType,
        targetValue: body.targetValue,
        targetDate: body.targetDate ? new Date(body.targetDate) : null,
      },
    });
    res.status(201).json({ item: await goalProgress(req.user!.id, goal) });
  }),
);

router.get(
  "/api/v1/goals/:id/progress",
  requireAuth,
  asyncHandler(async (req, res) => {
    const goal = await db.learningGoal.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!goal) throw new NotFoundError("GOAL_NOT_FOUND", "Goal not found.");
    res.json({ item: await goalProgress(req.user!.id, goal) });
  }),
);

router.patch(
  "/api/v1/goals/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const existing = await db.learningGoal.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new NotFoundError("GOAL_NOT_FOUND", "Goal not found.");
    const body = parse(goalPatchSchema, req.body);
    const goal = await db.learningGoal.update({
      where: { id: existing.id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        ...(body.metricType !== undefined
          ? { metricType: body.metricType }
          : {}),
        ...(body.targetValue !== undefined
          ? { targetValue: body.targetValue }
          : {}),
        ...(body.targetDate !== undefined
          ? { targetDate: body.targetDate ? new Date(body.targetDate) : null }
          : {}),
        ...(body.status !== undefined
          ? {
              status: body.status,
              completedAt:
                body.status === "completed" ? new Date() : existing.completedAt,
            }
          : {}),
      },
    });
    res.json({ item: await goalProgress(req.user!.id, goal) });
  }),
);

router.delete(
  "/api/v1/goals/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const deleted = await db.learningGoal.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (deleted.count === 0) {
      throw new NotFoundError("GOAL_NOT_FOUND", "Goal not found.");
    }
    res.status(204).send();
  }),
);
