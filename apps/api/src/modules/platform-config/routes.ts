// B10 platform configuration API + public subset. Sensitive keys need
// admin.config.write + MFA + recent auth; limited keys may be changed by
// PLATFORM_ADMIN (matrix Config=Limited). Secrets are never keys here.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { ConflictError, ForbiddenError } from "../../shared/errors.js";
import {
  actorOf, assertHighRisk, assertRecentAuth, hasPermission,
  requirePermission, withAdminActor, type Permission,
} from "../authorization/core.js";
import { audit } from "../audit/core.js";
import { iso, optionalPassword, parse, reasonField } from "../admin/shared.js";
import {
  CONFIG_BY_KEY, CONFIG_DEFS, configValues, invalidateConfigCache, validateConfigValue,
} from "./core.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

router.get("/api/v1/platform/config", asyncHandler(async (_req, res) => {
  const values = await configValues();
  const item: Record<string, unknown> = {};
  for (const def of CONFIG_DEFS) {
    if (def.public) item[def.key] = values.get(def.key);
  }
  res.json({ item });
}));

router.get(`${A}/config`, ...guard("admin.config.read"), asyncHandler(async (_req, res) => {
  const [values, rows] = await Promise.all([configValues(), db.platformSetting.findMany()]);
  res.json({
    items: CONFIG_DEFS.map((def) => {
      const row = rows.find((r) => r.key === def.key);
      return {
        key: def.key, label: def.label, description: def.description,
        value: values.get(def.key), defaultValue: def.defaultValue,
        sensitive: def.sensitive, public: def.public,
        version: row?.version ?? 0, updatedAt: iso(row?.updatedAt ?? null),
        updatedById: row?.updatedById ?? null,
      };
    }),
  });
}));

router.get(`${A}/config/history`, ...guard("admin.config.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({ key: z.string().max(120).optional() }).passthrough(), req.query);
  const rows = await db.platformSettingHistory.findMany({
    where: q.key ? { key: q.key } : {},
    orderBy: { createdAt: "desc" }, take: 100,
  });
  res.json({
    items: rows.map((r) => ({
      id: r.id, key: r.key, before: r.before, after: r.after,
      actorId: r.actorId, reason: r.reason, createdAt: iso(r.createdAt),
    })),
  });
}));

router.patch(`${A}/config`, ...guard("admin.config.write", "admin.config.write_limited"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    changes: z.record(z.string().max(120), z.unknown()),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  const entries = Object.entries(body.changes);
  if (!entries.length || entries.length > 25) {
    throw new ForbiddenError("INVALID_CHANGES", "Provide 1–25 configuration changes.");
  }
  const validated = entries.map(([key, value]) => {
    const def = CONFIG_BY_KEY.get(key);
    return { key, def, value: validateConfigValue(key, value) };
  });
  const sensitive = validated.filter((v) => v.def?.sensitive);
  if (sensitive.length) {
    if (!hasPermission(actor, "admin.config.write")) {
      throw new ForbiddenError(
        "CONFIG_SENSITIVE",
        `Sensitive configuration (${sensitive.map((s) => s.key).join(", ")}) requires a super admin.`,
      );
    }
    await assertHighRisk(req, body.currentPassword);
  } else {
    await assertRecentAuth(req, body.currentPassword);
  }
  const values = await configValues();
  await db.$transaction(async (tx) => {
    for (const change of validated) {
      const before = values.get(change.key) ?? null;
      await tx.platformSetting.upsert({
        where: { key: change.key },
        update: { value: change.value as never, version: { increment: 1 }, updatedById: actor.userId },
        create: { key: change.key, value: change.value as never, updatedById: actor.userId },
      });
      await tx.platformSettingHistory.create({
        data: {
          key: change.key, before: (before ?? undefined) as never,
          after: change.value as never, actorId: actor.userId, reason: body.reason,
        },
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.config.updated", targetType: "platform_config", targetId: change.key,
        reason: body.reason, before: { value: before }, after: { value: change.value },
        requestId: req.requestId, ip: req.ip,
      });
    }
  });
  invalidateConfigCache();
  res.json({ ok: true, changed: validated.map((v) => v.key) });
}));

router.post(`${A}/config/:key/reset`, ...guard("admin.config.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({ reason: reasonField, currentPassword: optionalPassword }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const key = String(req.params.key);
  const def = CONFIG_BY_KEY.get(key);
  if (!def) throw new ConflictError("UNKNOWN_CONFIG_KEY", "Unknown configuration key.");
  const values = await configValues();
  await db.$transaction(async (tx) => {
    await tx.platformSetting.deleteMany({ where: { key } });
    await tx.platformSettingHistory.create({
      data: {
        key, before: (values.get(key) ?? undefined) as never,
        after: def.defaultValue as never, actorId: actor.userId,
        reason: `Reset to default: ${body.reason}`,
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.config.reset", targetType: "platform_config", targetId: key,
      reason: body.reason, after: { value: def.defaultValue },
      requestId: req.requestId, ip: req.ip,
    });
  });
  invalidateConfigCache();
  res.json({ ok: true, key, value: def.defaultValue });
}));
