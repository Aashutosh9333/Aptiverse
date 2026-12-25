import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { NotFoundError, ValidationError } from "../../shared/errors.js";
import { categoryForNotificationType } from "../settings/core.js";

// B08: real in-app notifications (replaces the 501 stub). Creation is
// preference-gated in the B03/B05 notify helpers; email/push delivery
// requires a configured provider (see B08 provider-configuration.md).
export const router = Router();

router.get(
  "/api/v1/notifications",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        limit: z.coerce.number().int().min(1).max(100).default(30),
        cursor: z.string().max(128).optional(),
        unreadOnly: z.coerce.boolean().default(false),
      })
      .strict()
      .safeParse(req.query);
    if (!parsed.success) throw new ValidationError("VALIDATION_ERROR", "Invalid query.");
    const { limit, cursor, unreadOnly } = parsed.data;
    const rows = await db.notification.findMany({
      where: { userId: req.user!.id, ...(unreadOnly ? { read: false } : {}) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const page = rows.slice(0, limit);
    const unreadCount = await db.notification.count({
      where: { userId: req.user!.id, read: false },
    });
    res.json({
      items: page.map((n) => ({
        id: n.id, type: n.type, category: categoryForNotificationType(n.type),
        text: n.text, href: n.href, read: n.read,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount,
      nextCursor: rows.length > limit ? page[page.length - 1].id : null,
    });
  }),
);

router.patch(
  "/api/v1/notifications/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const parsed = z.object({ read: z.boolean() }).strict().safeParse(req.body ?? {});
    if (!parsed.success) throw new ValidationError("VALIDATION_ERROR", "Body must be { read: boolean }.");
    const updated = await db.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.id },
      data: { read: parsed.data.read },
    });
    if (updated.count === 0) throw new NotFoundError("NOTIFICATION_NOT_FOUND", "Notification not found.");
    res.json({ ok: true });
  }),
);

router.post(
  "/api/v1/notifications/read-all",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const updated = await db.notification.updateMany({
      where: { userId: req.user!.id, read: false },
      data: { read: true },
    });
    res.json({ ok: true, updated: updated.count });
  }),
);
