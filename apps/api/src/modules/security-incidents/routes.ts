// B10 security incidents: human-recorded, restricted, minimized.
// No automated detection is claimed; failed logins alone are not incidents.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { ConflictError, NotFoundError } from "../../shared/errors.js";
import {
  actorOf, assertHighRisk, requirePermission, withAdminActor, type Permission,
} from "../authorization/core.js";
import { audit } from "../audit/core.js";
import { fmtDate, iso, optionalPassword, parse, publicId, reasonField } from "../admin/shared.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

export const INCIDENT_CATEGORIES = [
  "account_compromise", "privilege_escalation", "unauthorized_access",
  "automation_abuse", "auth_outage", "data_exposure", "upload_abuse",
  "operational", "other",
] as const;

function dto(i: {
  id: string; publicId: string; title: string; category: string; severity: string;
  status: string; summary: string; containment: string | null; resolution: string | null;
  detectedAt: Date; ownerId: string | null; version: number;
  owner?: { name: string } | null;
  updates?: Array<{ id: string; kind: string; body: string; authorId: string | null; createdAt: Date }>;
}) {
  return {
    id: i.id, publicId: i.publicId, title: i.title, severity: i.severity,
    status: i.status, service: i.category, category: i.category,
    startedAt: fmtDate(i.detectedAt), detectedAt: iso(i.detectedAt),
    owner: i.owner?.name ?? "Unassigned", ownerId: i.ownerId,
    summary: i.summary, containment: i.containment, resolution: i.resolution,
    version: i.version,
    updates: (i.updates ?? []).map((u) => ({
      id: u.id, at: fmtDate(u.createdAt), author: u.authorId ?? "System",
      kind: u.kind, note: u.body, createdAt: iso(u.createdAt),
    })),
  };
}

router.get(`${A}/incidents`, ...guard("admin.incidents.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({
    status: z.string().max(40).optional(),
    severity: z.string().max(20).optional(),
  }).passthrough(), req.query);
  const rows = await db.securityIncident.findMany({
    where: {
      ...(q.status ? { status: q.status } : {}),
      ...(q.severity ? { severity: q.severity } : {}),
    },
    orderBy: { createdAt: "desc" }, take: 100,
    include: { owner: { select: { name: true } }, updates: { orderBy: { createdAt: "asc" } } },
  });
  res.json({ items: rows.map(dto) });
}));

router.post(`${A}/incidents`, ...guard("admin.incidents.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    category: z.enum(INCIDENT_CATEGORIES),
    severity: z.enum(["SEV-1", "SEV-2", "SEV-3", "SEV-4"]).default("SEV-3"),
    title: z.string().trim().min(3).max(300),
    summary: z.string().max(4000).default(""),
    ownerId: z.string().max(128).optional(),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const created = await db.$transaction(async (tx) => {
    const row = await tx.securityIncident.create({
      data: {
        publicId: publicId("INC"), category: body.category, severity: body.severity,
        title: body.title, summary: body.summary,
        ownerId: body.ownerId ?? actor.userId, createdById: actor.userId,
      },
      include: { owner: { select: { name: true } }, updates: true },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.incidents.created", targetType: "security_incident", targetId: row.id,
      reason: body.reason, after: { severity: body.severity, category: body.category },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.status(201).json({ item: dto(created) });
}));

router.patch(`${A}/incidents/:id`, ...guard("admin.incidents.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    status: z.enum(["open", "contained", "monitoring", "resolved", "closed"]).optional(),
    severity: z.enum(["SEV-1", "SEV-2", "SEV-3", "SEV-4"]).optional(),
    ownerId: z.string().max(128).nullable().optional(),
    containment: z.string().max(4000).optional(),
    resolution: z.string().max(4000).optional(),
    update: z.string().trim().min(1).max(4000).optional(),
    version: z.number().int().min(1),
    reason: reasonField,
    currentPassword: optionalPassword,
  }).strict(), req.body);
  await assertHighRisk(req, body.currentPassword);
  const existing = await db.securityIncident.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("INCIDENT_NOT_FOUND", "Incident not found.");
  if (existing.version !== body.version) throw new ConflictError("VERSION_CONFLICT", "Incident changed since you loaded it.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.securityIncident.update({
      where: { id: existing.id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.severity ? { severity: body.severity } : {}),
        ...(body.ownerId !== undefined ? { ownerId: body.ownerId } : {}),
        ...(body.containment !== undefined ? { containment: body.containment } : {}),
        ...(body.resolution !== undefined ? { resolution: body.resolution } : {}),
        ...(body.status === "contained" ? { containedAt: new Date() } : {}),
        ...(body.status === "resolved" ? { resolvedAt: new Date() } : {}),
        version: { increment: 1 },
      },
      include: { owner: { select: { name: true } }, updates: { orderBy: { createdAt: "asc" } } },
    });
    if (body.update) {
      await tx.securityIncidentUpdate.create({
        data: { incidentId: row.id, authorId: actor.userId, kind: "update", body: body.update },
      });
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.incidents.updated", targetType: "security_incident", targetId: row.id,
      reason: body.reason,
      before: { status: existing.status, severity: existing.severity },
      after: { status: row.status, severity: row.severity },
      requestId: req.requestId, ip: req.ip,
    });
    return tx.securityIncident.findUniqueOrThrow({
      where: { id: row.id },
      include: { owner: { select: { name: true } }, updates: { orderBy: { createdAt: "asc" } } },
    });
  });
  res.json({ item: dto(updated) });
}));
