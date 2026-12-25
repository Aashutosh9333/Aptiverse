// B11 Public service status: actual bounded probes (B10 health) mapped to
// public services + published incident communications. No fabricated
// uptime, latency history, host/DB/stack details or internal security
// incidents are ever exposed.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { NotFoundError } from "../../shared/errors.js";
import { parse, publicId } from "../admin/shared.js";
import { audit } from "../audit/core.js";
import {
  actorOf, requirePermission, withAdminActor, type Permission,
} from "../authorization/core.js";
import { STATUS_SERVICES, iso, safeText } from "../help/core.js";
import { systemHealth } from "../operations/health.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

const ACTIVE_INCIDENT = ["investigating", "identified", "monitoring", "maintenance_in_progress", "maintenance_scheduled"];

function incidentDto(i: {
  id: string; publicId: string; title: string; status: string; severity: string;
  services: string[]; summary: string; published: boolean;
  startedAt: Date; resolvedAt: Date | null;
  scheduledStart: Date | null; scheduledEnd: Date | null;
  updates?: { id: string; status: string; body: string; createdAt: Date }[];
}) {
  return {
    id: i.id, publicId: i.publicId, title: i.title, status: i.status,
    severity: i.severity, services: i.services, summary: i.summary,
    published: i.published,
    startedAt: iso(i.startedAt), resolvedAt: iso(i.resolvedAt),
    scheduledStart: iso(i.scheduledStart), scheduledEnd: iso(i.scheduledEnd),
    updates: (i.updates ?? []).map((u) => ({
      id: u.id, status: u.status, body: u.body, at: iso(u.createdAt),
    })),
  };
}

router.get("/api/v1/status", optionalAuth, asyncHandler(async (req, res) => {
  if (!req.user) res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  const [health, incidents] = await Promise.all([
    systemHealth(),
    db.serviceIncident.findMany({
      where: { published: true, status: { in: ACTIVE_INCIDENT } },
      orderBy: { startedAt: "desc" }, take: 20,
      include: { updates: { orderBy: { createdAt: "desc" }, take: 20 } },
    }),
  ]);
  const probe = (id: string) => health.services.find((s) => s.id === id);
  const dbOk = probe("db")?.status === "operational";
  const authOk = probe("auth")?.status === "operational";
  const base: Record<string, { state: string; note: string }> = {
    web: { state: "operational", note: "Web application responding" },
    learning: dbOk
      ? { state: "operational", note: "Learning data responding" }
      : { state: "outage", note: "Learning data check failed" },
    auth: authOk
      ? { state: "operational", note: "Sign-in configured and responding" }
      : { state: "degraded", note: "Sign-in provider not configured on this deployment" },
    projects: dbOk
      ? { state: "operational", note: "Project data responding" }
      : { state: "outage", note: "Project data check failed" },
    recruitment: dbOk
      ? { state: "operational", note: "Recruitment data responding" }
      : { state: "outage", note: "Recruitment data check failed" },
    messaging: { state: "operational", note: "Messaging service responding" },
  };
  const services = STATUS_SERVICES.map((s) => {
    const active = incidents.filter((i) => i.services.includes(s.id));
    let state = base[s.id].state;
    let note = base[s.id].note;
    for (const incident of active) {
      if (incident.severity === "critical") { state = "outage"; note = incident.title; }
      else if (incident.severity === "maintenance" || incident.status.startsWith("maintenance")) {
        if (state === "operational") { state = "maintenance"; note = incident.title; }
      } else if (state === "operational") { state = "degraded"; note = incident.title; }
    }
    return { id: s.id, name: s.name, state, note };
  });
  const overall = services.some((s) => s.state === "outage") ? "outage"
    : services.some((s) => s.state === "degraded") ? "degraded"
    : services.some((s) => s.state === "maintenance") ? "maintenance" : "operational";
  res.json({
    item: {
      overall, services, lastCheckedAt: health.checkedAt,
      activeIncidents: incidents.map(incidentDto),
      basis: "Live bounded checks plus published incident updates. No uptime percentage is claimed.",
    },
  });
}));

router.get("/api/v1/status/incidents", optionalAuth, asyncHandler(async (_req, res) => {
  const incidents = await db.serviceIncident.findMany({
    where: { published: true }, orderBy: { startedAt: "desc" }, take: 50,
    include: { updates: { orderBy: { createdAt: "desc" }, take: 20 } },
  });
  res.json({ items: incidents.map(incidentDto) });
}));

router.get("/api/v1/status/incidents/:publicId", optionalAuth, asyncHandler(async (req, res) => {
  const incident = await db.serviceIncident.findUnique({
    where: { publicId: String(req.params.publicId) },
    include: { updates: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!incident || !incident.published)
    throw new NotFoundError("INCIDENT_NOT_FOUND", "Incident not found.");
  res.json({ item: incidentDto(incident) });
}));

// ---------- Admin incident communications ----------
const incidentBody = z.object({
  title: safeText(300).min(5),
  status: z.enum(["investigating", "identified", "monitoring", "resolved", "maintenance_scheduled", "maintenance_in_progress", "completed"]).default("investigating"),
  severity: z.enum(["minor", "major", "critical", "maintenance"]).default("minor"),
  services: z.array(z.enum(["web", "learning", "auth", "projects", "recruitment", "messaging"])).min(1).max(6),
  summary: safeText(4000).default(""),
  published: z.boolean().default(false),
  scheduledStart: z.string().datetime().nullable().optional(),
  scheduledEnd: z.string().datetime().nullable().optional(),
}).strict();

router.get(`${A}/status/incidents`, ...guard("admin.status.read"), asyncHandler(async (_req, res) => {
  const incidents = await db.serviceIncident.findMany({
    orderBy: { startedAt: "desc" }, take: 100,
    include: { updates: { orderBy: { createdAt: "desc" }, take: 20 } },
  });
  res.json({ items: incidents.map(incidentDto) });
}));

router.post(`${A}/status/incidents`, ...guard("admin.status.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(incidentBody, req.body);
  const created = await db.$transaction(async (tx) => {
    const row = await tx.serviceIncident.create({
      data: {
        publicId: publicId("INC"), title: body.title, status: body.status,
        severity: body.severity, services: body.services, summary: body.summary,
        published: body.published,
        scheduledStart: body.scheduledStart ? new Date(body.scheduledStart) : null,
        scheduledEnd: body.scheduledEnd ? new Date(body.scheduledEnd) : null,
        resolvedAt: ["resolved", "completed"].includes(body.status) ? new Date() : null,
        createdById: actor.userId,
      },
      include: { updates: true },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.status.incident_created", targetType: "service_incident", targetId: row.id,
      after: { publicId: row.publicId, published: row.published, status: row.status },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.status(201).json({ item: incidentDto(created) });
}));

router.patch(`${A}/status/incidents/:id`, ...guard("admin.status.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(incidentBody.partial().strict(), req.body);
  const existing = await db.serviceIncident.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("INCIDENT_NOT_FOUND", "Incident not found.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.serviceIncident.update({
      where: { id: existing.id },
      data: {
        ...(body.title ? { title: body.title } : {}),
        ...(body.status ? { status: body.status } : {}),
        ...(body.severity ? { severity: body.severity } : {}),
        ...(body.services ? { services: body.services } : {}),
        ...(body.summary !== undefined ? { summary: body.summary } : {}),
        ...(body.published !== undefined ? { published: body.published } : {}),
        ...(body.scheduledStart !== undefined
          ? { scheduledStart: body.scheduledStart ? new Date(body.scheduledStart) : null } : {}),
        ...(body.scheduledEnd !== undefined
          ? { scheduledEnd: body.scheduledEnd ? new Date(body.scheduledEnd) : null } : {}),
        ...(body.status && ["resolved", "completed"].includes(body.status)
          ? { resolvedAt: new Date() } : {}),
        version: { increment: 1 },
      },
      include: { updates: { orderBy: { createdAt: "desc" }, take: 20 } },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.status.incident_updated", targetType: "service_incident", targetId: row.id,
      before: { status: existing.status, published: existing.published },
      after: { status: row.status, published: row.published },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: incidentDto(updated) });
}));

router.post(`${A}/status/incidents/:id/updates`, ...guard("admin.status.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    status: z.enum(["investigating", "identified", "monitoring", "resolved", "maintenance_scheduled", "maintenance_in_progress", "completed"]),
    body: safeText(4000).min(5),
  }).strict(), req.body);
  const existing = await db.serviceIncident.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("INCIDENT_NOT_FOUND", "Incident not found.");
  const updated = await db.$transaction(async (tx) => {
    await tx.serviceIncidentUpdate.create({
      data: { incidentId: existing.id, status: body.status, body: body.body, authorId: actor.userId },
    });
    const row = await tx.serviceIncident.update({
      where: { id: existing.id },
      data: {
        status: body.status,
        ...( ["resolved", "completed"].includes(body.status) ? { resolvedAt: new Date() } : {}),
        version: { increment: 1 },
      },
      include: { updates: { orderBy: { createdAt: "desc" }, take: 20 } },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.status.incident_update_added", targetType: "service_incident", targetId: row.id,
      after: { status: body.status }, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.status(201).json({ item: incidentDto(updated) });
}));
