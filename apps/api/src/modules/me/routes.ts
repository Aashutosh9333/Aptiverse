import { Router } from "express";
import { z } from "zod";

export const router = Router();

// Phase 1 personal state (progress + bookmarks). In-memory until auth + DB
// are connected; shapes match TopicProgress / SavedResource models.
const progress = new Map<string, { topic: string; status: string; updatedAt: string }>();
const bookmarks = new Set<string>();

router.get("/api/v1/me", (_req, res) => {
  res.json({ item: { id: "sample-learner", name: "Alex Morgan", sample: true } });
});

router.get("/api/v1/me/progress", (_req, res) => {
  res.json({ items: [...progress.values()] });
});

const progressSchema = z.object({ status: z.enum(["not-started", "in-progress", "completed"]) });
router.put("/api/v1/me/progress/:topic", (req, res) => {
  const parsed = progressSchema.safeParse(req.body);
  if (!parsed.success) { res.status(422).json({ error: "INVALID_PROGRESS" }); return; }
  const item = { topic: req.params.topic, status: parsed.data.status, updatedAt: new Date().toISOString() };
  progress.set(item.topic, item);
  res.json({ item });
});

router.get("/api/v1/me/bookmarks", (_req, res) => { res.json({ items: [...bookmarks] }); });
router.put("/api/v1/me/bookmarks/:id", (req, res) => { bookmarks.add(req.params.id); res.json({ saved: true, id: req.params.id }); });
router.delete("/api/v1/me/bookmarks/:id", (req, res) => { bookmarks.delete(req.params.id); res.status(204).send(); });
