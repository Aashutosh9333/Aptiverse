import { Router } from "express";
import { db } from "../../lib/db.js";
import { paths, topics } from "../../lib/seed-data.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { ConflictError, NotFoundError } from "../../shared/errors.js";

export const router = Router();

// Legacy catalogue reads serve the curated seed catalogue (labelled via
// `source`); the DB-backed learner catalogue is /api/v1/learning-paths.
// B18: enrollment was previously an unauthenticated fake success
// ({ enrolled: true } with nothing persisted). It now requires a session
// and writes a real, duplicate-safe Enrollment row for the DB path.
router.get("/api/v1/paths", (_req, res) => {
  res.json({ items: paths, source: "seed-catalogue" });
});

router.get("/api/v1/paths/:slug", (req, res) => {
  const path = paths.find((p) => p.slug === req.params.slug);
  if (!path) { res.status(404).json({ error: "PATH_NOT_FOUND" }); return; }
  res.json({
    item: path,
    topics: topics.filter((t) => t.pathSlug === path.slug),
    source: "seed-catalogue",
  });
});

router.post(
  "/api/v1/paths/:slug/enrollments",
  requireAuth,
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug ?? "").slice(0, 120);
    const path = await db.learningPath.findUnique({ where: { slug } });
    if (!path) throw new NotFoundError("PATH_NOT_FOUND", "Path not found.");
    if (path.status !== "live") {
      throw new ConflictError("PATH_NOT_LIVE", "This path is not live yet.");
    }
    const enrollment = await db.enrollment.upsert({
      where: { userId_pathId: { userId: req.user!.id, pathId: path.id } },
      update: {},
      create: { userId: req.user!.id, pathId: path.id },
    });
    res.status(201).json({
      enrolled: true,
      pathSlug: path.slug,
      enrollmentId: enrollment.id,
    });
  }),
);
