import { Router } from "express";
import { topics } from "../../lib/seed-data.js";

export const router = Router();

router.get("/api/v1/topics/:pathSlug/:topicSlug", (req, res) => {
  const topic = topics.find((t) => t.pathSlug === req.params.pathSlug && t.slug === req.params.topicSlug);
  if (!topic) { res.status(404).json({ error: "TOPIC_NOT_FOUND" }); return; }
  res.json({ item: topic });
});
