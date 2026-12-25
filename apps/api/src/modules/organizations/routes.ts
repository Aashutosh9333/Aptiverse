import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import {
  ORG_ADMIN_ROLES, ORG_ROLES, assertSafeUrl, cleanText,
  isJobPubliclyEligible, jobInclude, jobPublicDto, organizationPublicDto,
  pageMeta, pagination, requireOrgRole, slugify,
} from "../jobs/core.js";
import {
  audit, auditTx, hashInvitationToken, newInvitationToken,
  permissionsForRole, requireOrgContext, requireOrgWritable,
  requirePermission, type OrgContext,
} from "../recruitment/core.js";
import { notifyTx } from "../jobs/core.js";
import {
  actorOf as adminActorOf, requirePermission as requireAdminPermission,
  withAdminActor,
} from "../authorization/core.js";
import { audit as adminAudit } from "../audit/core.js";

// B05 organization foundation + B06 multi-tenant management. Public company DTO + eligible jobs;
// membership authorization for management; platform verification is
// decided only by platform admin (B06/B14 policies layer on top).
// Private member lists are never public; full recruiter admin is B06.

export const router = Router();

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success)
    throw new ValidationError("VALIDATION_ERROR", "Validation failed.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  return r.data;
}
const orgBody = z.object({
  name: z.string().min(2).max(160),
  description: z.string().max(5000).optional().default(""),
  industry: z.string().max(120).optional().default(""),
  sizeLabel: z.string().max(60).optional().default(""),
  headquarters: z.string().max(160).optional().default(""),
  websiteUrl: z.string().max(500).nullable().optional(),
});
const orgPatch = orgBody.partial().extend({
  version: z.number().int().min(1).optional(),
});

router.post("/api/v1/organizations", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(orgBody, req.body);
  const websiteUrl = assertSafeUrl(body.websiteUrl, "websiteUrl");
  const base = slugify(body.name);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
    try {
      const org = await db.$transaction(async (tx) => {
        const created = await tx.organization.create({
          data: {
            slug, name: cleanText(body.name, 160), description: cleanText(body.description),
            industry: cleanText(body.industry, 120), sizeLabel: cleanText(body.sizeLabel, 60),
            headquarters: cleanText(body.headquarters, 160), websiteUrl,
            createdById: req.user!.id,
          },
        });
        await tx.organizationMember.create({
          data: { organizationId: created.id, userId: req.user!.id, role: "owner", status: "active" },
        });
        return created;
      });
      res.status(201).json({ item: { ...organizationPublicDto(org), role: "owner" } });
      return;
    } catch (err) {
      if (!isUniqueViolation(err) || attempt === 4)
        throw new ConflictError("ORGANIZATION_SLUG_TAKEN", "Organization slug is taken.");
    }
  }
}));

router.get("/api/v1/me/organizations", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.organizationMember.findMany({
    where: { userId: req.user!.id, status: "active" },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });
  res.json({ items: rows.map((r) => ({ ...organizationPublicDto(r.organization), role: r.role, memberId: r.id, status: r.organization.status, permissions: permissionsForRole(r.role) })) });
}));

router.get("/api/v1/companies/:slug", optionalAuth, asyncHandler(async (req, res) => {
  const org = await db.organization.findUnique({ where: { slug: String(req.params.slug) } });
  if (!org || org.status !== "active")
    throw new NotFoundError("COMPANY_NOT_FOUND", "Company not found.");
  const jobs = await db.job.findMany({
    where: { organizationId: org.id, status: "PUBLISHED", OR: [{ deadlineAt: null }, { deadlineAt: { gt: new Date() } }] },
    include: jobInclude, orderBy: { publishedAt: "desc" }, take: 50,
  });
  res.json({ item: organizationPublicDto(org), jobs: jobs.map((j) => jobPublicDto(j)) });
}));

router.get("/api/v1/companies/:slug/jobs", optionalAuth, asyncHandler(async (req, res) => {
  const org = await db.organization.findUnique({ where: { slug: String(req.params.slug) }, select: { id: true, status: true } });
  if (!org || org.status !== "active")
    throw new NotFoundError("COMPANY_NOT_FOUND", "Company not found.");
  const { page, limit, skip } = pagination(req.query as Record<string, unknown>);
  const where = {
    organizationId: org.id, status: "PUBLISHED",
    OR: [{ deadlineAt: null }, { deadlineAt: { gt: new Date() } }],
  };
  const [total, jobs] = await Promise.all([
    db.job.count({ where }),
    db.job.findMany({ where, include: jobInclude, orderBy: { publishedAt: "desc" }, skip, take: limit }),
  ]);
  res.json({ items: jobs.filter((j) => isJobPubliclyEligible(j)).map((j) => jobPublicDto(j)), meta: pageMeta(total, page, limit) });
}));

router.get("/api/v1/organizations/:id", requireAuth, asyncHandler(async (req, res) => {
  const member = await requireOrgRole(String(req.params.id), req.user!.id, [...ORG_ROLES]);
  const org = await db.organization.findUniqueOrThrow({ where: { id: String(req.params.id) } });
  const members = await db.organizationMember.findMany({
    where: { organizationId: org.id, status: { not: "removed" } },
    select: { id: true, userId: true, role: true, status: true, createdAt: true, user: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const canSeeMembers = ["owner", "admin", "recruiter", "hiring_manager"].includes(member.role);
  res.json({
    item: { ...organizationPublicDto(org), version: org.version, role: member.role, status: org.status },
    members: (canSeeMembers ? members : members.filter((m) => m.userId === req.user!.id))
      .map((m) => ({ id: m.id, userId: m.userId, name: m.user.name, role: m.role, status: m.status, createdAt: m.createdAt })),
    permissions: permissionsForRole(member.role),
  });
}));

router.patch("/api/v1/organizations/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requirePermission(ctx, "org.manage"); requireOrgWritable(ctx);
  const body = parse(orgPatch, req.body);
  const data: Record<string, unknown> = { version: { increment: 1 } };
  if (body.name !== undefined) data.name = cleanText(body.name, 160);
  if (body.description !== undefined) data.description = cleanText(body.description);
  if (body.industry !== undefined) data.industry = cleanText(body.industry, 120);
  if (body.sizeLabel !== undefined) data.sizeLabel = cleanText(body.sizeLabel, 60);
  if (body.headquarters !== undefined) data.headquarters = cleanText(body.headquarters, 160);
  if (body.websiteUrl !== undefined) data.websiteUrl = assertSafeUrl(body.websiteUrl, "websiteUrl");
  const updated = await db.organization.updateMany({
    where: { id: String(req.params.id), ...(body.version ? { version: body.version } : {}) },
    data,
  });
  if (!updated.count) throw new ConflictError("VERSION_CONFLICT", "Organization changed; reload and retry.");
  const org = await db.organization.findUniqueOrThrow({ where: { id: String(req.params.id) } });
  await audit({ organizationId: org.id, actorId: req.user!.id, action: "organization.update", entityType: "organization", entityId: org.id });
  res.json({ item: { ...organizationPublicDto(org), version: org.version, status: org.status } });
}));


// --- B06 member management: permission-based, no privilege escalation.
// Admins manage recruiter/hiring_manager/interviewer/viewer only; only the
// owner grants owner/admin or modifies owner/admin members. Last owner is
// protected; removal deactivates hiring-team rows; suspension is reversible
// and immediately revokes access (membership lookup requires active).
function assertCanManageMember(ctx: OrgContext, targetRole: string, grantRole?: string) {
  requirePermission(ctx, "members.manage");
  if (ctx.role === "admin") {
    if (targetRole === "owner" || targetRole === "admin")
      throw new ForbiddenError("MEMBER_ESCALATION", "Admins cannot modify owner or admin members.");
    if (grantRole === "owner" || grantRole === "admin")
      throw new ForbiddenError("MEMBER_ESCALATION", "Admins cannot grant owner or admin roles.");
  }
}

router.get("/api/v1/organizations/:id/members", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  if (!["owner", "admin", "recruiter", "hiring_manager"].includes(ctx.role))
    throw new ForbiddenError("PERMISSION_DENIED", "Member list is limited to owner/admin/recruiter/hiring manager.");
  const members = await db.organizationMember.findMany({
    where: { organizationId: ctx.organizationId },
    select: { id: true, userId: true, role: true, status: true, createdAt: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" }, take: 200,
  });
  res.json({ items: members.map((m) => ({
    id: m.id, userId: m.userId, name: m.user.name,
    // Emails only for members.manage roles.
    email: ["owner", "admin"].includes(ctx.role) ? m.user.email : null,
    role: m.role, status: m.status, createdAt: m.createdAt,
  })) });
}));

router.get("/api/v1/organizations/:id/permissions", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  res.json({ item: { role: ctx.role, permissions: permissionsForRole(ctx.role) } });
}));

router.post("/api/v1/organizations/:id/members", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(z.object({
    userId: z.string().min(1).max(200),
    role: z.enum(ORG_ROLES).default("recruiter"),
  }), req.body);
  assertCanManageMember(ctx, body.role, body.role);
  const target = await db.user.findUnique({ where: { id: body.userId }, select: { id: true } });
  if (!target) throw new NotFoundError("USER_NOT_FOUND", "User not found.");
  const member = await db.$transaction(async (tx) => {
    const row = await tx.organizationMember.upsert({
      where: { organizationId_userId: { organizationId: ctx.organizationId, userId: body.userId } },
      update: { role: body.role, status: "active" },
      create: { organizationId: ctx.organizationId, userId: body.userId, role: body.role, status: "active", invitedById: req.user!.id },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: req.user!.id, action: "member.add", entityType: "member", entityId: row.id, metadata: { role: body.role } });
    return row;
  });
  res.status(201).json({ item: { id: member.id, userId: member.userId, role: member.role, status: member.status } });
}));

async function loadMember(ctx: OrgContext, memberId: string) {
  const member = await db.organizationMember.findFirst({
    where: { id: memberId, organizationId: ctx.organizationId },
  });
  if (!member) throw new NotFoundError("MEMBER_NOT_FOUND", "Member not found.");
  return member;
}
async function assertNotLastOwner(ctx: OrgContext, member: { role: string; status: string }, nextRole?: string, nextStatus?: string) {
  if (member.role !== "owner" || member.status !== "active") return;
  if ((nextRole && nextRole !== "owner") || (nextStatus && nextStatus !== "active")) {
    const owners = await db.organizationMember.count({
      where: { organizationId: ctx.organizationId, role: "owner", status: "active" },
    });
    if (owners <= 1) throw new ConflictError("LAST_OWNER", "Organization must keep at least one active owner. Transfer ownership first.");
  }
}

router.patch("/api/v1/organizations/:id/members/:memberId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(z.object({
    role: z.enum(ORG_ROLES).optional(),
    status: z.enum(["active", "invited", "suspended", "removed"]).optional(),
  }), req.body);
  const member = await loadMember(ctx, String(req.params.memberId));
  assertCanManageMember(ctx, member.role, body.role);
  await assertNotLastOwner(ctx, member, body.role, body.status);
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.organizationMember.update({
      where: { id: member.id },
      data: { ...(body.role ? { role: body.role } : {}), ...(body.status ? { status: body.status } : {}) },
    });
    if (body.status === "removed")
      await tx.hiringTeamMember.updateMany({
        where: { organizationId: ctx.organizationId, userId: member.userId },
        data: { status: "removed" },
      });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: req.user!.id, action: "member.update", entityType: "member", entityId: row.id, metadata: { role: row.role, status: row.status } });
    return row;
  });
  res.json({ item: { id: updated.id, userId: updated.userId, role: updated.role, status: updated.status } });
}));

router.delete("/api/v1/organizations/:id/members/:memberId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const member = await loadMember(ctx, String(req.params.memberId));
  assertCanManageMember(ctx, member.role);
  await assertNotLastOwner(ctx, member, undefined, "removed");
  await db.$transaction(async (tx) => {
    await tx.organizationMember.update({ where: { id: member.id }, data: { status: "removed" } });
    await tx.hiringTeamMember.updateMany({
      where: { organizationId: ctx.organizationId, userId: member.userId },
      data: { status: "removed" },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: req.user!.id, action: "member.remove", entityType: "member", entityId: member.id });
  });
  res.status(204).send();
}));

// Ownership transfer: owner only; target must be an active member; the
// previous owner becomes admin unless keepOwnerRole is explicitly true.
router.post("/api/v1/organizations/:id/transfer-ownership", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requirePermission(ctx, "org.transfer"); requireOrgWritable(ctx);
  const body = parse(z.object({
    memberId: z.string().min(1).max(200),
    keepOwnerRole: z.boolean().optional().default(false),
  }), req.body);
  const target = await loadMember(ctx, body.memberId);
  if (target.status !== "active")
    throw new ConflictError("MEMBER_NOT_ACTIVE", "Ownership can only transfer to an active member.");
  if (target.userId === req.user!.id)
    throw new ConflictError("ALREADY_OWNER", "You are already the owner.");
  await db.$transaction(async (tx) => {
    await tx.organizationMember.update({ where: { id: target.id }, data: { role: "owner" } });
    if (!body.keepOwnerRole)
      await tx.organizationMember.update({ where: { id: ctx.memberId }, data: { role: "admin" } });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: req.user!.id, action: "organization.transfer", entityType: "organization", entityId: ctx.organizationId, metadata: { toMemberId: target.id, keepOwnerRole: body.keepOwnerRole } });
    await notifyTx(tx, {
      userId: target.userId, type: "organization_ownership_transferred",
      text: "Organization ownership was transferred to you.", href: "/hire",
      dedupeKey: `org:${ctx.organizationId}:transfer:${target.id}:${Date.now()}`,
    });
  });
  res.json({ item: { organizationId: ctx.organizationId, ownerMemberId: target.id } });
}));

// --- Invitations: hashed, expiring, single-use, recipient-bound tokens.
// Email delivery is NOT claimed: the secure link is returned once to the
// inviter to share through their own channel.
const invitationBody = z.object({
  email: z.string().email().max(200),
  role: z.enum(ORG_ROLES).default("recruiter"),
  expiresInDays: z.number().int().min(1).max(30).optional().default(7),
});
function invitationDto(i: { id: string; email: string; role: string; status: string; expiresAt: Date; createdAt: Date }) {
  return { id: i.id, email: i.email, role: i.role, status: i.status, expiresAt: i.expiresAt, createdAt: i.createdAt };
}

router.post("/api/v1/organizations/:id/invitations", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(invitationBody, req.body);
  assertCanManageMember(ctx, body.role, body.role);
  const normalizedEmail = body.email.trim().toLowerCase();
  const existingMember = await db.organizationMember.findFirst({
    where: { organizationId: ctx.organizationId, status: "active", user: { email: { equals: normalizedEmail, mode: "insensitive" } } },
  });
  if (existingMember) throw new ConflictError("ALREADY_MEMBER", "That person is already an active member.");
  const { token, tokenHash } = newInvitationToken();
  const expiresAt = new Date(Date.now() + body.expiresInDays * 86_400_000);
  // Resend semantics: a new invitation for the same email revokes the old
  // pending token (partial unique index is the race backstop).
  const invitation = await db.$transaction(async (tx) => {
    await tx.organizationInvitation.updateMany({
      where: { organizationId: ctx.organizationId, normalizedEmail, status: "pending" },
      data: { status: "revoked", revokedAt: new Date() },
    });
    const row = await tx.organizationInvitation.create({
      data: {
        organizationId: ctx.organizationId, email: normalizedEmail, normalizedEmail,
        role: body.role, tokenHash, status: "pending",
        invitedById: req.user!.id, expiresAt,
      },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: req.user!.id, action: "invitation.create", entityType: "invitation", entityId: row.id, metadata: { role: body.role } });
    return row;
  });
  res.status(201).json({
    item: invitationDto(invitation),
    inviteLink: `/hire?invite=${token}`,
    deliveryNote: "Email delivery is not configured; share this secure link with the invitee yourself. It expires and works once.",
  });
}));

router.get("/api/v1/organizations/:id/invitations", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requirePermission(ctx, "members.manage");
  const rows = await db.organizationInvitation.findMany({
    where: { organizationId: ctx.organizationId },
    orderBy: { createdAt: "desc" }, take: 100,
  });
  // Lazy expiry display (accept path enforces it transactionally).
  const now = new Date();
  res.json({ items: rows.map((r) => invitationDto(
    r.status === "pending" && r.expiresAt <= now ? { ...r, status: "expired" } : r,
  )) });
}));

router.patch("/api/v1/organizations/:id/invitations/:invitationId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requirePermission(ctx, "members.manage"); requireOrgWritable(ctx);
  const body = parse(z.object({ role: z.enum(ORG_ROLES) }), req.body);
  assertCanManageMember(ctx, body.role, body.role);
  const updated = await db.organizationInvitation.updateMany({
    where: { id: String(req.params.invitationId), organizationId: ctx.organizationId, status: "pending" },
    data: { role: body.role },
  });
  if (!updated.count) throw new NotFoundError("INVITATION_NOT_FOUND", "Pending invitation not found.");
  const row = await db.organizationInvitation.findUniqueOrThrow({ where: { id: String(req.params.invitationId) } });
  await audit({ organizationId: ctx.organizationId, actorId: req.user!.id, action: "invitation.update", entityType: "invitation", entityId: row.id, metadata: { role: body.role } });
  res.json({ item: invitationDto(row) });
}));

router.delete("/api/v1/organizations/:id/invitations/:invitationId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requirePermission(ctx, "members.manage"); requireOrgWritable(ctx);
  const updated = await db.organizationInvitation.updateMany({
    where: { id: String(req.params.invitationId), organizationId: ctx.organizationId, status: "pending" },
    data: { status: "revoked", revokedAt: new Date() },
  });
  if (!updated.count) throw new NotFoundError("INVITATION_NOT_FOUND", "Pending invitation not found.");
  await audit({ organizationId: ctx.organizationId, actorId: req.user!.id, action: "invitation.revoke", entityType: "invitation", entityId: String(req.params.invitationId) });
  res.status(204).send();
}));

async function loadInvitationByToken(token: string) {
  const invitation = await db.organizationInvitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    include: { organization: { select: { id: true, name: true, status: true, isDemo: true } } },
  });
  if (!invitation) throw new NotFoundError("INVITATION_NOT_FOUND", "Invitation not found.");
  return invitation;
}

router.post("/api/v1/invitations/accept", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ token: z.string().min(10).max(500) }), req.body);
  const invitation = await loadInvitationByToken(body.token);
  if (invitation.status !== "pending")
    throw new ConflictError("INVITATION_NOT_PENDING", "This invitation was already used or revoked.");
  if (invitation.expiresAt <= new Date()) {
    await db.organizationInvitation.update({ where: { id: invitation.id }, data: { status: "expired" } });
    throw new ConflictError("INVITATION_EXPIRED", "This invitation has expired. Ask for a new one.");
  }
  if (invitation.organization.status === "suspended")
    throw new ForbiddenError("ORGANIZATION_SUSPENDED", "This organization is suspended.");
  // Recipient-bound: the signed-in account email must match the invitation.
  if ((req.user!.email ?? "").toLowerCase() !== invitation.normalizedEmail)
    throw new ForbiddenError("INVITATION_RECIPIENT_MISMATCH", "This invitation was issued to a different email address.");
  const member = await db.$transaction(async (tx) => {
    const claimed = await tx.organizationInvitation.updateMany({
      where: { id: invitation.id, status: "pending" },
      data: { status: "accepted", acceptedAt: new Date(), acceptedById: req.user!.id },
    });
    if (!claimed.count) throw new ConflictError("INVITATION_NOT_PENDING", "This invitation was already used.");
    const row = await tx.organizationMember.upsert({
      where: { organizationId_userId: { organizationId: invitation.organizationId, userId: req.user!.id } },
      update: { role: invitation.role, status: "active" },
      create: { organizationId: invitation.organizationId, userId: req.user!.id, role: invitation.role, status: "active", invitedById: invitation.invitedById },
    });
    await auditTx(tx, { organizationId: invitation.organizationId, actorId: req.user!.id, action: "invitation.accept", entityType: "invitation", entityId: invitation.id, metadata: { role: invitation.role } });
    if (invitation.invitedById)
      await notifyTx(tx, {
        userId: invitation.invitedById, type: "invitation_accepted",
        text: `${req.user!.name} accepted the invitation to join ${invitation.organization.name}.`,
        href: "/hire", dedupeKey: `invitation:${invitation.id}:accepted`,
      });
    return row;
  });
  res.json({ item: { organizationId: invitation.organizationId, organizationName: invitation.organization.name, role: member.role, memberId: member.id } });
}));

router.post("/api/v1/invitations/decline", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ token: z.string().min(10).max(500) }), req.body);
  const invitation = await loadInvitationByToken(body.token);
  if ((req.user!.email ?? "").toLowerCase() !== invitation.normalizedEmail)
    throw new ForbiddenError("INVITATION_RECIPIENT_MISMATCH", "This invitation was issued to a different email address.");
  const updated = await db.organizationInvitation.updateMany({
    where: { id: invitation.id, status: "pending" }, data: { status: "declined" },
  });
  if (!updated.count) throw new ConflictError("INVITATION_NOT_PENDING", "This invitation is no longer pending.");
  res.json({ item: { status: "declined" } });
}));

// Platform-admin organization suspension (B10 RBAC; org roles never grant
// this; legacy role=admin maps to SUPER_ADMIN).
router.post("/api/v1/admin/organizations/:id/suspension", requireAuth, withAdminActor, requireAdminPermission("admin.organizations.restrict"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    suspended: z.boolean(), note: z.string().max(1000).optional(),
  }), req.body);
  const org = await db.organization.findUnique({ where: { id: String(req.params.id) } });
  if (!org) throw new NotFoundError("ORGANIZATION_NOT_FOUND", "Organization not found.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.organization.update({
      where: { id: org.id }, data: { status: body.suspended ? "suspended" : "active" },
    });
    await auditTx(tx, { organizationId: org.id, actorId: req.user!.id, action: body.suspended ? "organization.suspend" : "organization.reinstate", entityType: "organization", entityId: org.id });
    await adminAudit(tx, {
      actorId: req.user!.id, actorRole: adminActorOf(req).roles[0] ?? null,
      action: body.suspended ? "admin.organizations.suspended" : "admin.organizations.reinstated",
      targetType: "organization", targetId: org.id,
      reason: body.note ?? null,
      before: { status: org.status }, after: { status: row.status },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: { ...organizationPublicDto(updated), status: updated.status } });
}));

router.post("/api/v1/organizations/:id/verification-request", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  await requireOrgRole(String(req.params.id), req.user!.id, ORG_ADMIN_ROLES);
  const org = await db.organization.findUniqueOrThrow({ where: { id: String(req.params.id) } });
  if (org.verificationStatus === "verified")
    throw new ConflictError("ALREADY_VERIFIED", "Organization is already verified.");
  const updated = await db.organization.update({
    where: { id: org.id }, data: { verificationStatus: "pending" },
  });
  res.json({ item: organizationPublicDto(updated) });
}));

router.post("/api/v1/admin/organizations/:id/verification", requireAuth, withAdminActor, requireAdminPermission("admin.organizations.verify"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    decision: z.enum(["verified", "rejected"]),
    note: z.string().max(1000).optional(),
  }), req.body);
  const org = await db.organization.findUnique({ where: { id: String(req.params.id) } });
  if (!org) throw new NotFoundError("ORGANIZATION_NOT_FOUND", "Organization not found.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.organization.update({
      where: { id: org.id },
      data: {
        verificationStatus: body.decision,
        verifiedAt: body.decision === "verified" ? new Date() : null,
        verificationNote: body.note ? cleanText(body.note, 1000) : null,
      },
    });
    await adminAudit(tx, {
      actorId: req.user!.id, actorRole: adminActorOf(req).roles[0] ?? null,
      action: "admin.organizations.verification", targetType: "organization", targetId: org.id,
      reason: body.note ?? null,
      before: { verificationStatus: org.verificationStatus },
      after: { verificationStatus: body.decision },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: organizationPublicDto(updated) });
}));
