import { Router } from "express";
import { db } from "../../lib/db.js";
import { resources } from "../../lib/seed-data.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { NotFoundError } from "../../shared/errors.js";

export const router = Router();

// B18: GET /api/v1/resources here was dead code — the DB-backed handler
// in modules/phase2/routes.ts is mounted earlier and always won. Only
// the detail route lives here now, and it resolves DB rows first (so ids
// returned by the list endpoint work), falling back to the curated seed
// catalogue (labelled) for legacy seed ids / DB-unavailable reads.
router.get(
  "/api/v1/resources/:id",
  asyncHandler(async (req, res) => {
    const id = String(req.params.id ?? "").slice(0, 120);
    try {
      const item = await db.resource.findUnique({ where: { id } });
      if (item) {
        res.json({ item, source: "database" });
        return;
      }
    } catch {
      // DB unavailable: fall through to the labelled seed catalogue.
    }
    const seed = resources.find((r) => r.id === id);
    if (!seed) throw new NotFoundError("RESOURCE_NOT_FOUND", "Resource not found.");
    res.json({ item: seed, source: "seed-catalogue" });
  }),
);
