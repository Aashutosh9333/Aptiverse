// B10 feature flags API. Writes need MFA + recent auth (high-risk);
// evaluation is backend-side for the caller's own subject only.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { ConflictError, NotFoundError, ValidationError } from "../../shared/errors.js";
import {
  actorOf, assertHighRisk, loadAdminActor, requirePermission, withAdminActor,
  type Permission,
} from "../authorization/core.js";
import { audit } from "../audit/core.js";
import { fmtDate, iso, optionalPassword, parse, reasonField } from "../admin/shared.js";
import { evaluateFlag, FLAG_BY_KEY, FLAG_DEFS, invalidateFlagCache } from "./core.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

const audienceSchema = z.object({
  roles: z.array(z.string().max(60)).max(20).optional(),
  organizationIds: z.array(z.string().max(128)).max(100).optional(),
  userIds: z.array(z.string().max(128)).max(100).optional(),
}).strict();

router.get("/api/v1/platform/flags/evaluate", optionalAuth, asyncHandler(async (req, res) => {
  const rows = await db.featureFlag.findMany();
  const actor = req.user ? await loadAdminActor(req.user).catch(() => null) : null;
  const orgIds = req.user
    ? (await db.organizationMember.findMany({
        where: { userId: req.user.id, status: "active" },
        select: { organizationId: true },
      })).map((m) => m.organizationId)
    : [];
  const item: Record<string, boolean> = {};
  for (const def of FLAG_DEFS) {
    const row = rows.find((r) => r.key === def.key);
    item[def.key] = evaluateFlag(
      row ?? { key: def.key, enabled: def.defaultEnabled, rolloutPercent: def.defaultEnabled ? 100 : 0, audience: {} },
      { userId: req.user?.id ?? null, roles: actor?.roles ?? [], organizationIds: orgIds },
    );
  }
  res.json({ item });
}));

router.get(`${A}/feature-flags`, ...guard("admin.flags.read"), asyncHandler(async (_req, res) => {
  const rows = await db.featureFlag.findMany({ orderBy: { key: "asc" } });
  res.json({
    items: FLAG_DEFS.map((def) => {
      const row = rows.find((r) => r.key === def.key);
      return {
        id: row?.id ?? def.key, key: def.key, name: def.name,
        description: def.description, area: def.area,
        enabled: row?.enabled ?? def.defaultEnabled,
        rollout: row?.rolloutPercent ?? (def.defaultEnabled ? 100 : 0),
        environment: row?.environment === "staging" ? "Staging" : "Production",
        audience: row?.audience ?? {}, version: row?.version ?? 0,
        updatedBy: row?.updatedById ?? "Seed",
        updatedAt: row ? fmtDate(row.updatedAt) : "—",
      };
    }),
  });
}));

router.get(`${A}/feature-flags/:key/history`, ...guard("admin.flags.read"), asyncHandler(async (req, res) => {
  const flag = await db.featureFlag.findUnique({ where: { key: String(req.params.key) } });
  if (!flag) throw new NotFoundError("FLAG_NOT_FOUND", "Feature flag not found.");
  const rows = await db.featureFlagHistory.findMany({
    where: { flagId: flag.id }, orderBy: { createdAt: "desc" }, take: 50,
  });
  res.json({
    items: rows.map((h) => ({
      id: h.id, flagKey: flag.key, change: h.reason, before: h.before, after: h.after,
      by: h.actorId ?? "System", at: fmtDate(h.createdAt), createdAt: iso(h.createdAt),
    })),
  });
}));

router.patch(`${A}/feature-flags/:key`, ...guard("admin.flags.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    enabled: z.boolean().optional(),
    rolloutPercent: z.number().int().min(0).max(100).optional(),
    environment: z.enum(["production", "staging"]).optional(),
    audience: audienceSchema.optional(),
    version: z.number().int().min(0),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const key = String(req.params.key);
  const def = FLAG_BY_KEY.get(key);
  if (!def) throw new ValidationError("UNKNOWN_FLAG", "Unknown feature flag. Internal/unregistered flags cannot be created from the UI.");
  const existing = await db.featureFlag.findUnique({ where: { key } });
  if (existing && existing.version !== body.version) {
    throw new ConflictError("VERSION_CONFLICT", "Flag changed since you loaded it; reload and retry.");
  }
  const before = existing
    ? { enabled: existing.enabled, rolloutPercent: existing.rolloutPercent, environment: existing.environment, audience: existing.audience }
    : { enabled: def.defaultEnabled, rolloutPercent: def.defaultEnabled ? 100 : 0, environment: "production", audience: {} };
  const after = {
    enabled: body.enabled ?? before.enabled,
    rolloutPercent: body.rolloutPercent ?? before.rolloutPercent,
    environment: body.environment ?? before.environment,
    audience: body.audience ?? before.audience,
  };
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.featureFlag.upsert({
      where: { key },
      update: { ...after, audience: after.audience as never, version: { increment: 1 }, updatedById: actor.userId },
      create: {
        key, name: def.name, description: def.description,
        ...after, audience: after.audience as never, updatedById: actor.userId,
      },
    });
    await tx.featureFlagHistory.create({
      data: {
        flagId: row.id, before: before as never, after: after as never,
        actorId: actor.userId, reason: body.reason,
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.flags.updated", targetType: "feature_flag", targetId: key,
      reason: body.reason, before, after,
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  invalidateFlagCache();
  res.json({
    item: {
      id: updated.id, key: updated.key, enabled: updated.enabled,
      rollout: updated.rolloutPercent, version: updated.version,
    },
  });
}));
