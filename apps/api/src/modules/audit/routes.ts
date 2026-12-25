// B10 audit explorer: full (super/auditor) vs limited (own-domain rows
// for platform admin/moderator). Export goes through dual approval.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import {
  actorOf, hasPermission, requirePermission, withAdminActor, type Permission,
} from "../authorization/core.js";
import { fmtDate, iso, parse } from "../admin/shared.js";
import { verifyAuditChain } from "./core.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

router.get(`${A}/audit`, ...guard("admin.audit.read", "admin.audit.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const q = parse(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    cursor: z.string().max(128).optional(),
    action: z.string().max(120).optional(),
    actorId: z.string().max(128).optional(),
    targetType: z.string().max(60).optional(),
    outcome: z.enum(["success", "denied", "failed"]).optional(),
    q: z.string().max(200).optional(),
  }).passthrough(), req.query);
  const full = hasPermission(actor, "admin.audit.read");
  const where: Record<string, unknown> = {};
  if (!full) {
    // Limited: own actions + moderation-domain rows (no export, no secrets).
    where.OR = [
      { actorId: actor.userId },
      { action: { startsWith: "admin.moderation." } },
      { action: { startsWith: "admin.enforcement." } },
      { action: { startsWith: "admin.appeals." } },
    ];
  }
  if (q.action) where.action = { contains: q.action };
  if (q.actorId && full) where.actorId = q.actorId;
  if (q.targetType) where.targetType = q.targetType;
  if (q.outcome) where.outcome = q.outcome;
  if (q.q) where.targetId = { contains: q.q };
  const rows = await db.adminAuditLog.findMany({
    where: where as never,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: q.limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
    include: { actor: { select: { name: true } } },
  });
  const page = rows.slice(0, q.limit);
  res.json({
    items: page.map((r) => ({
      id: r.id, at: fmtDate(r.createdAt), createdAt: iso(r.createdAt),
      actor: r.actor?.name ?? "System", actorId: r.actorId, actorRole: r.actorRole ?? "—",
      action: r.action, target: `${r.targetType}:${r.targetId}`,
      targetType: r.targetType, targetId: r.targetId,
      detail: r.reason ?? "", reason: r.reason,
      before: full ? r.before : null, after: full ? r.after : null,
      ip: r.ipMasked ?? "—", outcome: r.outcome, requestId: r.requestId,
      hash: r.hash, prevHash: r.prevHash,
    })),
    nextCursor: rows.length > q.limit ? page[page.length - 1]?.id ?? null : null,
    limited: !full,
  });
}));

router.get(`${A}/audit/verify`, ...guard("admin.audit.read"), asyncHandler(async (_req, res) => {
  const result = await verifyAuditChain(5000);
  res.json({
    item: {
      ...result, valid: result.brokenAt === null,
      note: "Hash-chained and append-only (tamper-evident). Not claimed tamper-proof against a database superuser.",
    },
  });
}));
