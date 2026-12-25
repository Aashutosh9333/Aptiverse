import { Router } from "express";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { ValidationError } from "../../shared/errors.js";
import {
  achievements,
  contributions,
  courses,
  dailyActivity,
  learningTime,
  overview,
  parseRange,
  quizzes,
  skills,
  streak,
} from "./service.js";

// B01 analytics API: authenticated, owner-scoped, bounded ranges,
// zero-filled series. Query: ?days=1..366 (default 30) &tz=<IANA>.

export const router = Router();
const base = "/api/v1/analytics/me";

router.get(
  `${base}/overview`,
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await overview(req.user!.id, parseRange(req.query)));
  }),
);

router.get(
  `${base}/activity`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const range = parseRange(req.query);
    const limitRaw = Number(req.query.limit ?? 20);
    if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 100) {
      throw new ValidationError(
        "INVALID_PAGINATION",
        "limit must be an integer between 1 and 100.",
      );
    }
    const [series, recent, byType] = await Promise.all([
      dailyActivity(req.user!.id, range),
      db.learningActivity.findMany({
        where: { userId: req.user!.id },
        orderBy: { occurredAt: "desc" },
        take: limitRaw,
      }),
      db.learningActivity.groupBy({
        by: ["type"],
        where: {
          userId: req.user!.id,
          occurredAt: { gte: range.from, lte: range.to },
        },
        _count: { _all: true },
      }),
    ]);
    res.json({
      range: { days: range.days, timezone: range.tz },
      series,
      totalInRange: series.reduce((a, d) => a + d.count, 0),
      byType: Object.fromEntries(byType.map((b) => [b.type, b._count._all])),
      recent,
    });
  }),
);

router.get(
  `${base}/streak`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const range = parseRange(req.query);
    res.json(await streak(req.user!.id, range.tz));
  }),
);

router.get(
  `${base}/learning-time`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const range = parseRange(req.query);
    res.json({
      range: { days: range.days, timezone: range.tz },
      ...(await learningTime(req.user!.id, range)),
    });
  }),
);

router.get(
  `${base}/courses`,
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ items: await courses(req.user!.id) });
  }),
);

router.get(
  `${base}/skills`,
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      items: await skills(req.user!.id),
      note: "Coverage = claimed/submitted tasks carrying the skill ÷ available tasks with it. Verified = review-backed evidence exists. Neither is a proficiency score.",
    });
  }),
);

router.get(
  `${base}/quizzes`,
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await quizzes(req.user!.id, parseRange(req.query)));
  }),
);

router.get(
  `${base}/contributions`,
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await contributions(req.user!.id, parseRange(req.query)));
  }),
);

router.get(
  `${base}/achievements`,
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ items: await achievements(req.user!.id) });
  }),
);
