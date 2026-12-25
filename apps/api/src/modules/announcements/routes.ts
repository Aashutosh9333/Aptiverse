// B10 announcements: draft → scheduled → published → archived/expired,
// audience-targeted, deduped notification delivery via the jobs processor.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { ConflictError, NotFoundError } from "../../shared/errors.js";
import {
  actorOf, requirePermission, withAdminActor, type Permission,
} from "../authorization/core.js";
import { audit } from "../audit/core.js";
import { fmtDate, iso, notify, parse, reasonField } from "../admin/shared.js";
import { configValue } from "../platform-config/core.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];
export const AUDIENCES = ["all", "learners", "organizations", "reviewers", "admins"] as const;

function dto(a: {
  id: string; title: string; body: string; audience: string; status: string;
  publishAt: Date | null; expiresAt: Date | null; publishedAt: Date | null;
  authorId: string | null; version: number; createdAt: Date;
}) {
  return {
    id: a.id, title: a.title, body: a.body, audience: a.audience,
    status: a.status === "published" ? "Published" : a.status === "scheduled" ? "Scheduled" : "Draft",
    statusKey: a.status,
    publishAt: iso(a.publishAt), expiresAt: iso(a.expiresAt),
    publishedAt: a.publishedAt ? fmtDate(a.publishedAt) : a.publishAt ? fmtDate(a.publishAt) : "—",
    author: a.authorId ?? "Platform", version: a.version, createdAt: iso(a.createdAt),
  };
}

router.get("/api/v1/platform/announcements", optionalAuth, asyncHandler(async (req, res) => {
  const enabled = await configValue<boolean>("notifications.announcementsEnabled").catch(() => true);
  if (!enabled) {
    res.json({ items: [] });
    return;
  }
  const audiences = ["all"];
  if (req.user) {
    audiences.push("learners");
    const [orgMember, assignments] = await Promise.all([
      db.organizationMember.findFirst({ where: { userId: req.user.id, status: "active" }, select: { id: true } }),
      db.platformRoleAssignment.findFirst({ where: { userId: req.user.id, revokedAt: null }, select: { id: true } }),
    ]);
    if (orgMember) audiences.push("organizations");
    if (assignments || req.user.role === "admin") audiences.push("admins");
    if (req.user.role === "reviewer") audiences.push("reviewers");
  }
  const rows = await db.platformAnnouncement.findMany({
    where: {
      status: "published", audience: { in: audiences },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: { publishedAt: "desc" }, take: 20,
  });
  res.json({ items: rows.map(dto) });
}));

router.get(`${A}/announcements`, ...guard("admin.announcements.read"), asyncHandler(async (_req, res) => {
  const rows = await db.platformAnnouncement.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  res.json({ items: rows.map(dto) });
}));

const annBody = z.object({
  title: z.string().trim().min(3).max(300),
  body: z.string().trim().min(1).max(4000),
  audience: z.enum(AUDIENCES).default("all"),
  publishAt: z.string().max(40).optional(),
  expiresAt: z.string().max(40).optional(),
  publishNow: z.boolean().default(false),
  reason: reasonField,
}).strict();

async function deliver(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], ann: { id: string; title: string; audience: string }) {
  if (ann.audience !== "all" && ann.audience !== "learners") return;
  const users = await tx.user.findMany({
    where: { isAnonymous: false, banned: false }, select: { id: true }, take: 1000,
  });
  for (const u of users) {
    await notify(tx, u.id, "product.announcement", ann.title, "/home", `announcement:${ann.id}:${u.id}`).catch(() => {});
  }
}

router.post(`${A}/announcements`, ...guard("admin.announcements.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(annBody, req.body);
  const publishAt = body.publishAt ? new Date(body.publishAt) : null;
  const status = body.publishNow ? "published" : publishAt && publishAt > new Date() ? "scheduled" : "draft";
  const created = await db.$transaction(async (tx) => {
    const row = await tx.platformAnnouncement.create({
      data: {
        title: body.title, body: body.body, audience: body.audience, status,
        publishAt, expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        publishedAt: status === "published" ? new Date() : null,
        authorId: actor.userId,
      },
    });
    if (status === "published") await deliver(tx, row);
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.announcements.created", targetType: "announcement", targetId: row.id,
      reason: body.reason, after: { status, audience: body.audience },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.status(201).json({ item: dto(created) });
}));

router.patch(`${A}/announcements/:id`, ...guard("admin.announcements.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    title: z.string().trim().min(3).max(300).optional(),
    body: z.string().trim().min(1).max(4000).optional(),
    audience: z.enum(AUDIENCES).optional(),
    status: z.enum(["draft", "scheduled", "published", "archived"]).optional(),
    publishAt: z.string().max(40).nullable().optional(),
    expiresAt: z.string().max(40).nullable().optional(),
    version: z.number().int().min(1),
    reason: reasonField,
  }).strict(), req.body);
  const existing = await db.platformAnnouncement.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("ANNOUNCEMENT_NOT_FOUND", "Announcement not found.");
  if (existing.version !== body.version) throw new ConflictError("VERSION_CONFLICT", "Announcement changed since you loaded it.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.platformAnnouncement.update({
      where: { id: existing.id },
      data: {
        ...(body.title ? { title: body.title } : {}),
        ...(body.body ? { body: body.body } : {}),
        ...(body.audience ? { audience: body.audience } : {}),
        ...(body.status ? { status: body.status } : {}),
        ...(body.publishAt !== undefined ? { publishAt: body.publishAt ? new Date(body.publishAt) : null } : {}),
        ...(body.expiresAt !== undefined ? { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null } : {}),
        ...(body.status === "published" && existing.status !== "published" ? { publishedAt: new Date() } : {}),
        version: { increment: 1 },
      },
    });
    if (body.status === "published" && existing.status !== "published") await deliver(tx, row);
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.announcements.updated", targetType: "announcement", targetId: row.id,
      reason: body.reason,
      before: { status: existing.status }, after: { status: row.status },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: dto(updated) });
}));
