// B14 Institutions / Cohorts / Academic Operations API.
// Tenant rule: every handler loads InstitutionContext (active
// OrganizationMember + InstitutionProfile) and checks a scoped
// institution permission; non-members get 404, insufficient scope 403.
// Platform verification decisions use B10 permissions only — institution
// roles grant no platform permission and vice versa. B13 research is
// wired: GET /institutions/:orgId/research returns the institution's
// B13 research collections (metadata only). Grades are
// confidential: students only ever see RELEASED grades, notifications
// never carry points/feedback, exports are permission-gated + audited.
import { Router, type Request } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import {
  createRateLimiter,
  sensitiveRateLimit,
} from "../../middleware/rate-limit.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { parse, toCsv } from "../admin/shared.js";
import {
  actorOf,
  requirePermission as requirePlatformPermission,
  withAdminActor,
} from "../authorization/core.js";
import {
  assertSafeUrl,
  cleanText,
  pageMeta,
  pagination,
  slugify,
} from "../jobs/core.js";
import {
  hashInvitationToken,
  newInvitationToken,
} from "../recruitment/core.js";
import {
  ASSIGNMENT_TYPES,
  ATTENDANCE_STATUSES,
  COHORT_STATUSES,
  CURRICULUM_KINDS,
  INSTITUTION_ROLES,
  INSTITUTION_TYPES,
  LATE_POLICIES,
  ORG_CAPABILITIES,
  ROLE_PERMISSIONS,
  ROLE_RANK,
  SCOPE_TYPES,
  buildIcs,
  canGrantRole,
  canManageMemberRole,
  canTransitionCohort,
  cohortAcceptsStaff,
  cohortAcceptsStudents,
  iso,
  isInstitutionRole,
  orgMemberRoleFor,
  parseBulkCsv,
  settingsWithDefaults,
  submissionDecision,
  summarizeAttendance,
  validateBulkRows,
  type AttendanceStatus,
  type InstitutionRole,
} from "./core.js";
import {
  actorTopRole,
  announcementDto,
  assignmentDto,
  attendanceFor,
  auditInstitution,
  can,
  cohortDto,
  cohortScope,
  completionDto,
  completionEligibility,
  curriculumDto,
  curriculumProgressFor,
  departmentDto,
  eventDto,
  gradeDtoForStaff,
  gradeDtoForStudent,
  gradebookFor,
  institutionDto,
  invitationDto,
  loadCohortContext,
  loadInstitutionContext,
  notifyInstitution,
  programDto,
  requirePerm,
  requireWritable,
  termDto,
  type InstitutionContext,
  type Tx,
} from "./service.js";

export const router = Router();
const writeLimit = createRateLimiter({
  name: "institution-write",
  windowMs: 15 * 60_000,
  max: 600,
});

const idParam = (req: Request, name: string) => String(req.params[name]);
const roleSchema = z.enum(INSTITUTION_ROLES);
const dateSchema = z.string().datetime();
const optDate = dateSchema.nullable().optional();

function auditMeta(req: Request) {
  return { requestId: req.requestId, ip: req.ip };
}

async function loadOrgProfile(organizationId: string) {
  const [org, profile] = await Promise.all([
    db.organization.findUnique({ where: { id: organizationId } }),
    db.institutionProfile.findUnique({ where: { organizationId } }),
  ]);
  if (!org || !profile) {
    throw new NotFoundError("INSTITUTION_NOT_FOUND", "Institution not found.");
  }
  return { org, profile };
}

/** Count active INSTITUTION-scope owners (final-owner protection). */
async function activeOwnerCount(tx: Tx | typeof db, organizationId: string) {
  return tx.institutionRoleAssignment.count({
    where: {
      organizationId, role: "INSTITUTION_OWNER",
      scopeType: "INSTITUTION", status: "ACTIVE",
    },
  });
}

async function assertNotFinalOwner(
  organizationId: string,
  targetUserId: string,
) {
  const isOwner = await db.institutionRoleAssignment.findFirst({
    where: {
      organizationId, userId: targetUserId, role: "INSTITUTION_OWNER",
      scopeType: "INSTITUTION", status: "ACTIVE",
    },
    select: { id: true },
  });
  if (isOwner && (await activeOwnerCount(db, organizationId)) <= 1) {
    throw new ConflictError(
      "FINAL_OWNER",
      "The institution must keep at least one active owner. Grant ownership to another member first.",
    );
  }
}

/** Sync OrganizationMember.role with the institution role mapping,
 *  without clobbering a B05/B06 recruitment role (dual-capability orgs). */
async function syncOrgMemberRole(
  tx: Tx,
  organizationId: string,
  userId: string,
  role: InstitutionRole,
) {
  const member = await tx.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { id: true, role: true },
  });
  if (!member) return;
  if (["owner", "admin", "member"].includes(member.role)) {
    await tx.organizationMember.update({
      where: { id: member.id },
      data: { role: orgMemberRoleFor(role) },
    });
  }
}

/** Grant/replace the INSTITUTION-scope role assignment for a member. */
async function setInstitutionRole(
  tx: Tx,
  organizationId: string,
  userId: string,
  role: InstitutionRole,
  assignedById: string,
) {
  await tx.institutionRoleAssignment.updateMany({
    where: {
      organizationId, userId, scopeType: "INSTITUTION",
      status: "ACTIVE", role: { not: role },
    },
    data: { status: "REVOKED" },
  });
  await tx.institutionRoleAssignment.upsert({
    where: {
      organizationId_userId_role_scopeType_scopeId: {
        organizationId, userId, role,
        scopeType: "INSTITUTION", scopeId: "",
      },
    },
    update: { status: "ACTIVE", assignedById },
    create: {
      organizationId, userId, role,
      scopeType: "INSTITUTION", scopeId: "", assignedById,
    },
  });
  await syncOrgMemberRole(tx, organizationId, userId, role);
}

// ---------------------------------------------------------------------------
// Institution lifecycle
// ---------------------------------------------------------------------------

const createInstitutionBody = z.object({
  name: z.string().min(2).max(160),
  displayName: z.string().min(2).max(160).optional(),
  description: z.string().max(5000).optional().default(""),
  institutionType: z.enum(INSTITUTION_TYPES).optional().default("OTHER"),
  website: z.string().max(500).nullable().optional(),
  location: z.string().max(200).optional().default(""),
  academicTimezone: z.string().min(1).max(64).optional().default("UTC"),
  capabilities: z
    .array(z.enum(ORG_CAPABILITIES))
    .max(4)
    .optional()
    .default(["EDUCATIONAL_INSTITUTION"]),
});

router.post(
  "/api/v1/institutions",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(createInstitutionBody, req.body);
    const website = assertSafeUrl(body.website, "website");
    const capabilities = [...new Set(body.capabilities)];
    if (
      !capabilities.includes("EDUCATIONAL_INSTITUTION") &&
      !capabilities.includes("TRAINING_PROVIDER")
    ) {
      throw new ValidationError(
        "CAPABILITY_REQUIRED",
        "An institution needs the EDUCATIONAL_INSTITUTION or TRAINING_PROVIDER capability.",
      );
    }
    const base = slugify(body.name);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
      try {
        const created = await db.$transaction(async (tx) => {
          const org = await tx.organization.create({
            data: {
              slug,
              name: cleanText(body.name, 160),
              description: cleanText(body.description),
              websiteUrl: website,
              capabilities,
              createdById: req.user!.id,
            },
          });
          const profile = await tx.institutionProfile.create({
            data: {
              organizationId: org.id,
              institutionType: body.institutionType,
              displayName: cleanText(body.displayName ?? body.name, 160),
              description: cleanText(body.description),
              website,
              location: cleanText(body.location, 200),
              academicTimezone: body.academicTimezone,
              settings: {},
            },
          });
          await tx.organizationMember.create({
            data: {
              organizationId: org.id, userId: req.user!.id,
              role: "owner", status: "active",
            },
          });
          await tx.institutionRoleAssignment.create({
            data: {
              organizationId: org.id, userId: req.user!.id,
              role: "INSTITUTION_OWNER", scopeType: "INSTITUTION",
              scopeId: "", assignedById: req.user!.id,
            },
          });
          await auditInstitution(tx, {
            organizationId: org.id, actorId: req.user!.id,
            actorRole: "INSTITUTION_OWNER",
            action: "institution.create",
            targetType: "institution", targetId: org.id,
            metadata: { institutionType: body.institutionType, capabilities },
            ...auditMeta(req),
          });
          return { org, profile };
        });
        const ctx = await loadInstitutionContext(created.org.id, req.user!.id);
        res.status(201).json({
          item: institutionDto(created.org, created.profile, ctx),
        });
        return;
      } catch (err) {
        if (!isUniqueViolation(err) || attempt === 4) {
          if (isUniqueViolation(err)) {
            throw new ConflictError(
              "INSTITUTION_SLUG_TAKEN",
              "An institution with a similar name already exists.",
            );
          }
          throw err;
        }
      }
    }
  }),
);

router.get(
  "/api/v1/users/me/institutions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const memberships = await db.organizationMember.findMany({
      where: { userId: req.user!.id, status: "active" },
      select: { organizationId: true },
      orderBy: { createdAt: "asc" },
    });
    const items = [];
    for (const m of memberships) {
      const profile = await db.institutionProfile.findUnique({
        where: { organizationId: m.organizationId },
      });
      if (!profile) continue;
      const org = await db.organization.findUniqueOrThrow({
        where: { id: m.organizationId },
      });
      const ctx = await loadInstitutionContext(m.organizationId, req.user!.id);
      items.push(institutionDto(org, profile, ctx));
    }
    res.json({ items });
  }),
);

router.get(
  "/api/v1/institutions/:orgId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    const { org, profile } = await loadOrgProfile(ctx.organizationId);
    res.json({ item: institutionDto(org, profile, ctx) });
  }),
);

const patchInstitutionBody = z.object({
  name: z.string().min(2).max(160).optional(),
  displayName: z.string().min(2).max(160).optional(),
  description: z.string().max(5000).optional(),
  institutionType: z.enum(INSTITUTION_TYPES).optional(),
  website: z.string().max(500).nullable().optional(),
  location: z.string().max(200).optional(),
  academicTimezone: z.string().min(1).max(64).optional(),
  capabilities: z.array(z.enum(ORG_CAPABILITIES)).max(4).optional(),
});

router.patch(
  "/api/v1/institutions/:orgId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.update");
    requireWritable(ctx);
    const body = parse(patchInstitutionBody, req.body);
    const website =
      body.website !== undefined
        ? assertSafeUrl(body.website, "website")
        : undefined;
    if (body.capabilities) {
      const caps = [...new Set(body.capabilities)];
      if (
        !caps.includes("EDUCATIONAL_INSTITUTION") &&
        !caps.includes("TRAINING_PROVIDER")
      ) {
        throw new ValidationError(
          "CAPABILITY_REQUIRED",
          "An institution must keep EDUCATIONAL_INSTITUTION or TRAINING_PROVIDER.",
        );
      }
      body.capabilities = caps;
    }
    const { org, profile } = await db.$transaction(async (tx) => {
      const orgRow = await tx.organization.update({
        where: { id: ctx.organizationId },
        data: {
          ...(body.name !== undefined ? { name: cleanText(body.name, 160) } : {}),
          ...(body.description !== undefined
            ? { description: cleanText(body.description) }
            : {}),
          ...(website !== undefined ? { websiteUrl: website } : {}),
          ...(body.capabilities ? { capabilities: body.capabilities } : {}),
          version: { increment: 1 },
        },
      });
      const profileRow = await tx.institutionProfile.update({
        where: { organizationId: ctx.organizationId },
        data: {
          ...(body.displayName !== undefined
            ? { displayName: cleanText(body.displayName, 160) }
            : {}),
          ...(body.description !== undefined
            ? { description: cleanText(body.description) }
            : {}),
          ...(body.institutionType ? { institutionType: body.institutionType } : {}),
          ...(website !== undefined ? { website } : {}),
          ...(body.location !== undefined
            ? { location: cleanText(body.location, 200) }
            : {}),
          ...(body.academicTimezone
            ? { academicTimezone: body.academicTimezone }
            : {}),
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.update",
        targetType: "institution", targetId: ctx.organizationId,
        metadata: { fields: Object.keys(body) }, ...auditMeta(req),
      });
      return { org: orgRow, profile: profileRow };
    });
    res.json({ item: institutionDto(org, profile, ctx) });
  }),
);

// ---------------------------------------------------------------------------
// Verification (request: institution; decision: B10 platform admin only)
// ---------------------------------------------------------------------------

router.post(
  "/api/v1/institutions/:orgId/verification-request",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.verification.request");
    requireWritable(ctx);
    const body = parse(
      z.object({
        note: z.string().max(2000).optional().default(""),
        documentRefs: z
          .array(
            z.object({
              label: z.string().min(1).max(200),
              url: z.string().min(1).max(1000),
            }).strict(),
          )
          .max(10)
          .optional()
          .default([]),
      }),
      req.body,
    );
    for (const ref of body.documentRefs) assertSafeUrl(ref.url, "documentRefs.url");
    const { profile } = await loadOrgProfile(ctx.organizationId);
    if (profile.verificationStatus === "VERIFIED") {
      throw new ConflictError("ALREADY_VERIFIED", "Institution is already verified.");
    }
    const pending = await db.institutionVerificationRequest.findFirst({
      where: { organizationId: ctx.organizationId, status: "PENDING" },
      select: { id: true },
    });
    if (pending) {
      throw new ConflictError(
        "VERIFICATION_PENDING",
        "A verification request is already pending review.",
      );
    }
    const request = await db.$transaction(async (tx) => {
      const row = await tx.institutionVerificationRequest.create({
        data: {
          organizationId: ctx.organizationId,
          requestedById: req.user!.id,
          note: cleanText(body.note, 2000),
          documentRefs: body.documentRefs,
        },
      });
      await tx.institutionProfile.update({
        where: { organizationId: ctx.organizationId },
        data: { verificationStatus: "PENDING" },
      });
      await tx.organization.update({
        where: { id: ctx.organizationId },
        data: { verificationStatus: "pending" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.verification.request",
        targetType: "institution_verification", targetId: row.id,
        ...auditMeta(req),
      });
      return row;
    });
    res.status(201).json({
      item: {
        id: request.id, status: request.status,
        verificationStatus: "PENDING", createdAt: iso(request.createdAt),
      },
    });
  }),
);

router.get(
  "/api/v1/institutions/:orgId/verification",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    const { profile } = await loadOrgProfile(ctx.organizationId);
    const requests = await db.institutionVerificationRequest.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    res.json({
      item: {
        verificationStatus: profile.verificationStatus,
        verifiedAt: iso(profile.verifiedAt),
        verificationNote: profile.verificationNote,
        requests: requests.map((r) => ({
          id: r.id, status: r.status, note: r.note,
          decisionReason: r.decisionReason,
          requestedById: r.requestedById,
          reviewedAt: iso(r.reviewedAt), createdAt: iso(r.createdAt),
        })),
      },
    });
  }),
);

router.post(
  "/api/v1/admin/institutions/:orgId/verification-decision",
  requireAuth, withAdminActor,
  requirePlatformPermission("admin.organizations.verify"),
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const orgId = idParam(req, "orgId");
    const body = parse(
      z.object({
        decision: z.enum(["VERIFIED", "REJECTED"]),
        reason: z.string().max(2000).optional(),
      }),
      req.body,
    );
    const { profile } = await loadOrgProfile(orgId);
    const pending = await db.institutionVerificationRequest.findFirst({
      where: { organizationId: orgId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    if (!pending) {
      throw new ConflictError(
        "NO_PENDING_VERIFICATION",
        "There is no pending verification request for this institution.",
      );
    }
    // No self-verify: the reviewer cannot be the requester, nor an
    // owner/admin of the institution being verified.
    if (pending.requestedById === req.user!.id) {
      throw new ForbiddenError(
        "SELF_VERIFICATION",
        "The verification requester cannot decide their own request.",
      );
    }
    const ownGrant = await db.institutionRoleAssignment.findFirst({
      where: {
        organizationId: orgId, userId: req.user!.id, status: "ACTIVE",
        role: { in: ["INSTITUTION_OWNER", "INSTITUTION_ADMIN"] },
      },
      select: { id: true },
    });
    if (ownGrant) {
      throw new ForbiddenError(
        "SELF_VERIFICATION",
        "Institution owners/admins cannot verify their own institution.",
      );
    }
    const updated = await db.$transaction(async (tx) => {
      const now = new Date();
      await tx.institutionVerificationRequest.update({
        where: { id: pending.id },
        data: {
          status: body.decision === "VERIFIED" ? "APPROVED" : "REJECTED",
          decisionReason: body.reason ? cleanText(body.reason, 2000) : null,
          reviewedById: req.user!.id,
          reviewedAt: now,
        },
      });
      const profileRow = await tx.institutionProfile.update({
        where: { organizationId: orgId },
        data: {
          verificationStatus: body.decision,
          verificationNote: body.reason ? cleanText(body.reason, 2000) : null,
          verifiedById: body.decision === "VERIFIED" ? req.user!.id : null,
          verifiedAt: body.decision === "VERIFIED" ? now : null,
        },
      });
      await tx.organization.update({
        where: { id: orgId },
        data: {
          verificationStatus:
            body.decision === "VERIFIED" ? "verified" : "rejected",
          verifiedAt: body.decision === "VERIFIED" ? now : null,
          verificationNote: body.reason ? cleanText(body.reason, 2000) : null,
        },
      });
      await auditInstitution(tx, {
        organizationId: orgId, actorId: req.user!.id,
        actorRole: actorOf(req).roles[0] ?? null,
        action: "admin.institutions.verification_decision",
        targetType: "institution", targetId: orgId,
        metadata: {
          decision: body.decision,
          previousStatus: profile.verificationStatus,
          requestId: pending.id,
        },
        ...auditMeta(req),
      });
      await notifyInstitution(tx, {
        userId: pending.requestedById,
        type: "institution_verification_decision",
        text: `Your institution verification was ${body.decision === "VERIFIED" ? "approved" : "rejected"}.`,
        href: `/institutions/${orgId}`,
        dedupeKey: `institution:${orgId}:verification:${pending.id}`,
      });
      return profileRow;
    });
    res.json({
      item: {
        organizationId: orgId,
        verificationStatus: updated.verificationStatus,
        verifiedAt: iso(updated.verifiedAt),
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/institutions/:orgId/members",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.members.read");
    const { page, limit, skip } = pagination(req.query as Record<string, unknown>);
    const role = typeof req.query.role === "string" ? req.query.role : undefined;
    const departmentId =
      typeof req.query.departmentId === "string" ? req.query.departmentId : undefined;
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : undefined;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    let userIds: string[] | undefined;
    if (role || departmentId) {
      const grants = await db.institutionRoleAssignment.findMany({
        where: {
          organizationId: ctx.organizationId, status: "ACTIVE",
          ...(role ? { role } : {}),
          ...(departmentId
            ? { scopeType: "DEPARTMENT", scopeId: departmentId }
            : {}),
        },
        select: { userId: true },
      });
      userIds = [...new Set(grants.map((g) => g.userId))];
    }
    const where = {
      organizationId: ctx.organizationId,
      ...(status ? { status } : { status: { not: "removed" } }),
      ...(userIds ? { userId: { in: userIds } } : {}),
      ...(search
        ? {
            user: {
              OR: [
                { name: { contains: search, mode: "insensitive" as const } },
                { email: { contains: search, mode: "insensitive" as const } },
              ],
            },
          }
        : {}),
    };
    const [total, members] = await Promise.all([
      db.organizationMember.count({ where }),
      db.organizationMember.findMany({
        where, skip, take: limit, orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
    ]);
    const grants = await db.institutionRoleAssignment.findMany({
      where: {
        organizationId: ctx.organizationId, status: "ACTIVE",
        userId: { in: members.map((m) => m.userId) },
      },
      select: { userId: true, role: true, scopeType: true, scopeId: true },
    });
    const canSeeEmail = can(ctx, "institution.members.manage");
    res.json({
      items: members.map((m) => {
        const mine = grants.filter((g) => g.userId === m.userId);
        const institutionGrant = mine
          .filter((g) => g.scopeType === "INSTITUTION")
          .sort((a, b) => ROLE_RANK[b.role as InstitutionRole] - ROLE_RANK[a.role as InstitutionRole])[0];
        return {
          id: m.id,
          userId: m.userId,
          name: m.user.name,
          email: canSeeEmail ? m.user.email : null,
          role: institutionGrant?.role ?? null,
          grants: mine,
          status: m.status,
          createdAt: iso(m.createdAt),
        };
      }),
      meta: pageMeta(total, page, limit),
    });
  }),
);

const patchMemberBody = z.object({
  role: roleSchema.optional(),
  status: z.enum(["active", "suspended", "removed"]).optional(),
});

router.patch(
  "/api/v1/institutions/:orgId/members/:memberId",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.members.manage");
    requireWritable(ctx);
    const body = parse(patchMemberBody, req.body);
    const member = await db.organizationMember.findFirst({
      where: { id: idParam(req, "memberId"), organizationId: ctx.organizationId },
    });
    if (!member) throw new NotFoundError("MEMBER_NOT_FOUND", "Member not found.");
    const actorRole = actorTopRole(ctx);
    if (!actorRole) {
      throw new ForbiddenError("PERMISSION_DENIED", "No institution role.");
    }
    const targetGrant = await db.institutionRoleAssignment.findFirst({
      where: {
        organizationId: ctx.organizationId, userId: member.userId,
        scopeType: "INSTITUTION", status: "ACTIVE",
      },
      orderBy: { createdAt: "asc" },
    });
    const targetRole = (targetGrant?.role ?? "OBSERVER") as InstitutionRole;
    if (!canManageMemberRole(actorRole, targetRole)) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot modify a member whose role is at or above yours.",
      );
    }
    if (body.role && !canGrantRole(actorRole, body.role)) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot grant a role at or above your own rank.",
      );
    }
    const demotingOwner =
      targetRole === "INSTITUTION_OWNER" &&
      ((body.role && body.role !== "INSTITUTION_OWNER") ||
        (body.status && body.status !== "active"));
    if (demotingOwner) await assertNotFinalOwner(ctx.organizationId, member.userId);
    const updated = await db.$transaction(async (tx) => {
      if (body.role) {
        await setInstitutionRole(
          tx, ctx.organizationId, member.userId, body.role, req.user!.id,
        );
      }
      const row = body.status
        ? await tx.organizationMember.update({
            where: { id: member.id }, data: { status: body.status },
          })
        : member;
      if (body.status === "removed" || body.status === "suspended") {
        // Suspension/removal revokes scoped grants and cohort access
        // immediately (context loading requires active membership).
        await tx.institutionRoleAssignment.updateMany({
          where: { organizationId: ctx.organizationId, userId: member.userId },
          data: { status: "REVOKED" },
        });
        if (body.status === "removed") {
          await tx.cohortMembership.updateMany({
            where: {
              userId: member.userId, status: "ACTIVE",
              cohort: { organizationId: ctx.organizationId },
            },
            data: { status: "WITHDRAWN" },
          });
        }
      }
      if (body.status === "active" && targetGrant) {
        // Restore: re-activate the member's previous institution grant.
        await tx.institutionRoleAssignment.update({
          where: { id: targetGrant.id }, data: { status: "ACTIVE" },
        });
      }
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole, action: "institution.member.update",
        targetType: "member", targetId: member.id,
        metadata: { role: body.role ?? targetRole, status: row.status },
        ...auditMeta(req),
      });
      return row;
    });
    res.json({
      item: {
        id: updated.id, userId: updated.userId,
        role: body.role ?? targetRole, status: updated.status,
      },
    });
  }),
);

router.delete(
  "/api/v1/institutions/:orgId/members/:memberId",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.members.manage");
    requireWritable(ctx);
    const member = await db.organizationMember.findFirst({
      where: { id: idParam(req, "memberId"), organizationId: ctx.organizationId },
    });
    if (!member) throw new NotFoundError("MEMBER_NOT_FOUND", "Member not found.");
    const actorRole = actorTopRole(ctx);
    const targetGrant = await db.institutionRoleAssignment.findFirst({
      where: {
        organizationId: ctx.organizationId, userId: member.userId,
        scopeType: "INSTITUTION", status: "ACTIVE",
      },
    });
    const targetRole = (targetGrant?.role ?? "OBSERVER") as InstitutionRole;
    if (!actorRole || !canManageMemberRole(actorRole, targetRole)) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot remove a member whose role is at or above yours.",
      );
    }
    if (targetRole === "INSTITUTION_OWNER") {
      await assertNotFinalOwner(ctx.organizationId, member.userId);
    }
    await db.$transaction(async (tx) => {
      await tx.organizationMember.update({
        where: { id: member.id }, data: { status: "removed" },
      });
      await tx.institutionRoleAssignment.updateMany({
        where: { organizationId: ctx.organizationId, userId: member.userId },
        data: { status: "REVOKED" },
      });
      await tx.cohortMembership.updateMany({
        where: {
          userId: member.userId, status: "ACTIVE",
          cohort: { organizationId: ctx.organizationId },
        },
        data: { status: "WITHDRAWN" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole, action: "institution.member.remove",
        targetType: "member", targetId: member.id, ...auditMeta(req),
      });
    });
    res.status(204).send();
  }),
);

// ---------------------------------------------------------------------------
// Invitations (OrganizationInvitation reuse; role = institution role)
// ---------------------------------------------------------------------------

async function validateInvitationScope(
  organizationId: string,
  scope: {
    cohortId?: string | null;
    departmentId?: string | null;
    programId?: string | null;
  },
) {
  if (scope.cohortId) {
    const cohort = await db.cohort.findFirst({
      where: { id: scope.cohortId, organizationId },
      select: { id: true },
    });
    if (!cohort) {
      throw new ValidationError("INVALID_COHORT", "Cohort does not belong to this institution.");
    }
  }
  if (scope.departmentId) {
    const dept = await db.department.findFirst({
      where: { id: scope.departmentId, organizationId },
      select: { id: true },
    });
    if (!dept) {
      throw new ValidationError("INVALID_DEPARTMENT", "Department does not belong to this institution.");
    }
  }
  if (scope.programId) {
    const prog = await db.academicProgram.findFirst({
      where: { id: scope.programId, organizationId },
      select: { id: true },
    });
    if (!prog) {
      throw new ValidationError("INVALID_PROGRAM", "Program does not belong to this institution.");
    }
  }
}

async function createInvitation(
  tx: Tx,
  input: {
    organizationId: string;
    email: string;
    role: InstitutionRole;
    invitedById: string;
    expiresInDays: number;
    cohortId?: string | null;
    departmentId?: string | null;
    programId?: string | null;
  },
) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const { token, tokenHash } = newInvitationToken();
  // Resend semantics (B06): a new invitation revokes the old pending one.
  await tx.organizationInvitation.updateMany({
    where: {
      organizationId: input.organizationId, normalizedEmail,
      status: "pending",
    },
    data: { status: "revoked", revokedAt: new Date() },
  });
  const row = await tx.organizationInvitation.create({
    data: {
      organizationId: input.organizationId,
      email: normalizedEmail,
      normalizedEmail,
      role: input.role,
      tokenHash,
      status: "pending",
      invitedById: input.invitedById,
      expiresAt: new Date(Date.now() + input.expiresInDays * 86_400_000),
      cohortId: input.cohortId ?? null,
      departmentId: input.departmentId ?? null,
      programId: input.programId ?? null,
    },
  });
  return { row, token };
}

const invitationBody = z.object({
  email: z.string().email().max(200),
  role: roleSchema.default("STUDENT"),
  cohortId: z.string().max(200).nullable().optional(),
  departmentId: z.string().max(200).nullable().optional(),
  programId: z.string().max(200).nullable().optional(),
  expiresInDays: z.number().int().min(1).max(30).optional().default(7),
});

router.post(
  "/api/v1/institutions/:orgId/invitations",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.invitations.manage");
    requireWritable(ctx);
    const body = parse(invitationBody, req.body);
    const actorRole = actorTopRole(ctx);
    if (!actorRole || !canGrantRole(actorRole, body.role)) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot invite at a role at or above your own rank.",
      );
    }
    await validateInvitationScope(ctx.organizationId, body);
    const normalizedEmail = body.email.trim().toLowerCase();
    const existingMember = await db.organizationMember.findFirst({
      where: {
        organizationId: ctx.organizationId, status: "active",
        user: { email: { equals: normalizedEmail, mode: "insensitive" } },
      },
      select: { id: true },
    });
    if (existingMember) {
      throw new ConflictError("ALREADY_MEMBER", "That person is already an active member.");
    }
    const { row, token } = await db.$transaction(async (tx) => {
      const created = await createInvitation(tx, {
        organizationId: ctx.organizationId,
        email: body.email, role: body.role,
        invitedById: req.user!.id,
        expiresInDays: body.expiresInDays,
        cohortId: body.cohortId, departmentId: body.departmentId,
        programId: body.programId,
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole, action: "institution.invitation.create",
        targetType: "invitation", targetId: created.row.id,
        metadata: { role: body.role, cohortId: body.cohortId ?? null },
        ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({
      item: invitationDto(row),
      inviteLink: `/institutions/invite?token=${token}`,
      deliveryNote:
        "Email delivery is not configured; share this secure link with the invitee yourself. It expires and works once.",
    });
  }),
);

router.get(
  "/api/v1/institutions/:orgId/invitations",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.invitations.manage");
    const rows = await db.organizationInvitation.findMany({
      where: {
        organizationId: ctx.organizationId,
        role: { in: [...INSTITUTION_ROLES] },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    res.json({ items: rows.map(invitationDto) });
  }),
);

router.post(
  "/api/v1/institution-invitations/:token/accept",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const token = idParam(req, "token");
    const invitation = await db.organizationInvitation.findUnique({
      where: { tokenHash: hashInvitationToken(token) },
      include: {
        organization: { select: { id: true, name: true, status: true } },
      },
    });
    if (!invitation || !isInstitutionRole(invitation.role)) {
      throw new NotFoundError("INVITATION_NOT_FOUND", "Invitation not found.");
    }
    if (invitation.status !== "pending") {
      throw new ConflictError(
        "INVITATION_NOT_PENDING",
        "This invitation was already used or revoked.",
      );
    }
    if (invitation.expiresAt <= new Date()) {
      await db.organizationInvitation.update({
        where: { id: invitation.id }, data: { status: "expired" },
      });
      throw new ConflictError(
        "INVITATION_EXPIRED",
        "This invitation has expired. Ask for a new one.",
      );
    }
    if (invitation.organization.status === "suspended") {
      throw new ForbiddenError(
        "ORGANIZATION_SUSPENDED",
        "This institution is suspended.",
      );
    }
    if ((req.user!.email ?? "").toLowerCase() !== invitation.normalizedEmail) {
      throw new ForbiddenError(
        "INVITATION_RECIPIENT_MISMATCH",
        "This invitation was issued to a different email address.",
      );
    }
    const role = invitation.role as InstitutionRole;
    const result = await db.$transaction(async (tx) => {
      const claimed = await tx.organizationInvitation.updateMany({
        where: { id: invitation.id, status: "pending" },
        data: {
          status: "accepted", acceptedAt: new Date(),
          acceptedById: req.user!.id,
        },
      });
      if (!claimed.count) {
        throw new ConflictError("INVITATION_NOT_PENDING", "This invitation was already used.");
      }
      const existing = await tx.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: invitation.organizationId,
            userId: req.user!.id,
          },
        },
      });
      const member = existing
        ? await tx.organizationMember.update({
            where: { id: existing.id },
            data: {
              status: "active",
              ...( ["owner", "admin", "member"].includes(existing.role)
                ? { role: orgMemberRoleFor(role) }
                : {}),
            },
          })
        : await tx.organizationMember.create({
            data: {
              organizationId: invitation.organizationId,
              userId: req.user!.id,
              role: orgMemberRoleFor(role),
              status: "active",
              invitedById: invitation.invitedById,
            },
          });
      await setInstitutionRole(
        tx, invitation.organizationId, req.user!.id, role,
        invitation.invitedById ?? req.user!.id,
      );
      // Scoped placement from the invitation.
      if (invitation.departmentId) {
        await tx.institutionRoleAssignment.upsert({
          where: {
            organizationId_userId_role_scopeType_scopeId: {
              organizationId: invitation.organizationId,
              userId: req.user!.id, role,
              scopeType: "DEPARTMENT", scopeId: invitation.departmentId,
            },
          },
          update: { status: "ACTIVE" },
          create: {
            organizationId: invitation.organizationId,
            userId: req.user!.id, role,
            scopeType: "DEPARTMENT", scopeId: invitation.departmentId,
            assignedById: invitation.invitedById,
          },
        });
      }
      if (invitation.programId) {
        await tx.institutionRoleAssignment.upsert({
          where: {
            organizationId_userId_role_scopeType_scopeId: {
              organizationId: invitation.organizationId,
              userId: req.user!.id, role,
              scopeType: "PROGRAM", scopeId: invitation.programId,
            },
          },
          update: { status: "ACTIVE" },
          create: {
            organizationId: invitation.organizationId,
            userId: req.user!.id, role,
            scopeType: "PROGRAM", scopeId: invitation.programId,
            assignedById: invitation.invitedById,
          },
        });
      }
      let cohortMembership = null;
      if (invitation.cohortId) {
        const cohort = await tx.cohort.findFirst({
          where: {
            id: invitation.cohortId,
            organizationId: invitation.organizationId,
          },
        });
        if (cohort) {
          if (role === "STUDENT" && cohort.capacity !== null) {
            const activeStudents = await tx.cohortMembership.count({
              where: { cohortId: cohort.id, role: "STUDENT", status: "ACTIVE" },
            });
            if (activeStudents >= cohort.capacity) {
              throw new ConflictError(
                "COHORT_FULL",
                "This cohort has reached its capacity.",
              );
            }
          }
          cohortMembership = await tx.cohortMembership.upsert({
            where: {
              cohortId_userId: {
                cohortId: cohort.id, userId: req.user!.id,
              },
            },
            update: { role, status: "ACTIVE", completedAt: null },
            create: { cohortId: cohort.id, userId: req.user!.id, role },
          });
        }
      }
      await auditInstitution(tx, {
        organizationId: invitation.organizationId, actorId: req.user!.id,
        actorRole: role, action: "institution.invitation.accept",
        targetType: "invitation", targetId: invitation.id,
        metadata: { role, cohortId: invitation.cohortId },
        ...auditMeta(req),
      });
      if (invitation.invitedById) {
        await notifyInstitution(tx, {
          userId: invitation.invitedById,
          type: "institution_invitation_accepted",
          text: `${req.user!.name} accepted the invitation to join ${invitation.organization.name}.`,
          href: `/institutions/${invitation.organizationId}`,
          dedupeKey: `institution-invitation:${invitation.id}:accepted`,
        });
      }
      return { member, cohortMembership };
    });
    res.json({
      item: {
        organizationId: invitation.organizationId,
        organizationName: invitation.organization.name,
        role, memberId: result.member.id,
        cohortId: invitation.cohortId,
      },
    });
  }),
);

router.post(
  "/api/v1/institution-invitations/:invitationId/revoke",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const invitation = await db.organizationInvitation.findUnique({
      where: { id: idParam(req, "invitationId") },
      select: { id: true, organizationId: true, role: true },
    });
    if (!invitation || !isInstitutionRole(invitation.role)) {
      throw new NotFoundError("INVITATION_NOT_FOUND", "Invitation not found.");
    }
    const ctx = await loadInstitutionContext(
      invitation.organizationId, req.user!.id,
    );
    requirePerm(ctx, "institution.invitations.manage");
    requireWritable(ctx);
    const updated = await db.$transaction(async (tx) => {
      const result = await tx.organizationInvitation.updateMany({
        where: {
          id: invitation.id, organizationId: ctx.organizationId,
          status: "pending",
        },
        data: { status: "revoked", revokedAt: new Date() },
      });
      if (result.count) {
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole,
          action: "institution.invitation.revoke",
          targetType: "invitation", targetId: invitation.id,
          ...auditMeta(req),
        });
      }
      return result;
    });
    if (!updated.count) {
      throw new NotFoundError("INVITATION_NOT_FOUND", "Pending invitation not found.");
    }
    res.json({ item: { id: invitation.id, status: "revoked" } });
  }),
);

// ---------------------------------------------------------------------------
// Bulk enrollment (invitations only — never default-password accounts)
// ---------------------------------------------------------------------------

const bulkBody = z.object({
  csv: z.string().max(500_000).optional(),
  rows: z
    .array(
      z.object({
        email: z.string().max(200),
        name: z.string().max(200).optional().default(""),
        role: z.string().max(60).optional().default("STUDENT"),
        cohortCode: z.string().max(100).optional().default(""),
        departmentCode: z.string().max(100).optional().default(""),
        programCode: z.string().max(100).optional().default(""),
      }),
    )
    .max(1000)
    .optional(),
  expiresInDays: z.number().int().min(1).max(30).optional().default(14),
});

async function bulkPlan(ctx: InstitutionContext, body: z.infer<typeof bulkBody>) {
  let rawRows;
  let parseErrors: { line: number; email: string; code: string; message: string }[] = [];
  if (body.csv !== undefined) {
    const parsed = parseBulkCsv(body.csv);
    rawRows = parsed.rows;
    parseErrors = parsed.errors;
  } else if (body.rows) {
    rawRows = body.rows.map((r, i) => ({
      line: i + 2,
      email: r.email.trim().toLowerCase(),
      name: r.name,
      role: r.role.toUpperCase() || "STUDENT",
      cohortCode: r.cohortCode,
      departmentCode: r.departmentCode,
      programCode: r.programCode,
    }));
  } else {
    throw new ValidationError(
      "BULK_INPUT_REQUIRED",
      "Provide csv text or rows array.",
    );
  }
  if (rawRows.length > 1000) {
    throw new ValidationError("BULK_TOO_LARGE", "At most 1000 rows per import.");
  }
  const { valid, errors } = validateBulkRows(rawRows);
  const allErrors = [...parseErrors, ...errors];
  const actorRole = actorTopRole(ctx);
  const [cohorts, departments, programs, members] = await Promise.all([
    db.cohort.findMany({
      where: { organizationId: ctx.organizationId },
      select: { id: true, code: true },
    }),
    db.department.findMany({
      where: { organizationId: ctx.organizationId },
      select: { id: true, code: true },
    }),
    db.academicProgram.findMany({
      where: { organizationId: ctx.organizationId },
      select: { id: true, name: true },
    }),
    db.organizationMember.findMany({
      where: { organizationId: ctx.organizationId, status: "active" },
      select: { user: { select: { email: true } } },
    }),
  ]);
  const cohortByCode = new Map(cohorts.map((c) => [c.code, c.id]));
  const deptByCode = new Map(departments.map((d) => [d.code, d.id]));
  const programByName = new Map(programs.map((p) => [p.name, p.id]));
  const memberEmails = new Set(members.map((m) => m.user.email.toLowerCase()));
  const planned = [];
  for (const row of valid) {
    const role = row.role as InstitutionRole;
    if (!actorRole || !canGrantRole(actorRole, role)) {
      allErrors.push({
        line: row.line, email: row.email, code: "ROLE_ESCALATION",
        message: "You cannot invite at a role at or above your own rank.",
      });
      continue;
    }
    if (memberEmails.has(row.email)) {
      allErrors.push({
        line: row.line, email: row.email, code: "ALREADY_MEMBER",
        message: "Already an active member of this institution.",
      });
      continue;
    }
    let cohortId: string | null = null;
    let departmentId: string | null = null;
    let programId: string | null = null;
    if (row.cohortCode) {
      cohortId = cohortByCode.get(row.cohortCode) ?? null;
      if (!cohortId) {
        allErrors.push({
          line: row.line, email: row.email, code: "UNKNOWN_COHORT",
          message: `No cohort with code ${row.cohortCode} in this institution.`,
        });
        continue;
      }
    }
    if (row.departmentCode) {
      departmentId = deptByCode.get(row.departmentCode) ?? null;
      if (!departmentId) {
        allErrors.push({
          line: row.line, email: row.email, code: "UNKNOWN_DEPARTMENT",
          message: `No department with code ${row.departmentCode} in this institution.`,
        });
        continue;
      }
    }
    if (row.programCode) {
      programId = programByName.get(row.programCode) ?? null;
      if (!programId) {
        allErrors.push({
          line: row.line, email: row.email, code: "UNKNOWN_PROGRAM",
          message: `No program named ${row.programCode} in this institution.`,
        });
        continue;
      }
    }
    planned.push({ ...row, role, cohortId, departmentId, programId });
  }
  return { planned, errors: allErrors };
}

router.post(
  "/api/v1/institutions/:orgId/bulk-enrollment/preview",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.invitations.manage");
    const body = parse(bulkBody, req.body);
    const { planned, errors } = await bulkPlan(ctx, body);
    res.json({
      item: {
        validCount: planned.length,
        errorCount: errors.length,
        rows: planned.map((r) => ({
          line: r.line, email: r.email, name: r.name, role: r.role,
          cohortCode: r.cohortCode, departmentCode: r.departmentCode,
          programCode: r.programCode,
        })),
        errors,
        note: "Commit creates invitations only. No accounts or passwords are created.",
      },
    });
  }),
);

router.post(
  "/api/v1/institutions/:orgId/bulk-enrollment/commit",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.invitations.manage");
    requireWritable(ctx);
    const body = parse(bulkBody, req.body);
    const { planned, errors } = await bulkPlan(ctx, body);
    const created = await db.$transaction(async (tx) => {
      const out = [];
      for (const row of planned) {
        const { row: invitation, token } = await createInvitation(tx, {
          organizationId: ctx.organizationId,
          email: row.email, role: row.role,
          invitedById: req.user!.id,
          expiresInDays: body.expiresInDays,
          cohortId: row.cohortId, departmentId: row.departmentId,
          programId: row.programId,
        });
        out.push({
          line: row.line, email: row.email, role: row.role,
          invitationId: invitation.id,
          inviteLink: `/institutions/invite?token=${token}`,
        });
      }
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.bulk_enrollment.commit",
        targetType: "institution", targetId: ctx.organizationId,
        metadata: { created: out.length, errors: errors.length },
        ...auditMeta(req),
      });
      return out;
    });
    res.status(201).json({
      item: {
        createdCount: created.length,
        errorCount: errors.length,
        invitations: created,
        errors,
        note: "Invitations only — no accounts or default passwords were created. Share each invite link through your own channel.",
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Departments / programs / terms
// ---------------------------------------------------------------------------

function crudHandlers(kind: "departments" | "programs" | "terms") {
  const perm =
    kind === "departments"
      ? "institution.departments.manage"
      : kind === "programs"
        ? "institution.programs.manage"
        : "institution.terms.manage";
  return { perm } as const;
}

const departmentBody = z.object({
  name: z.string().min(2).max(200),
  code: z.string().min(1).max(40).regex(/^[A-Za-z0-9_-]+$/),
  description: z.string().max(2000).optional().default(""),
  headUserId: z.string().max(200).nullable().optional(),
});
const departmentPatch = departmentBody.partial().extend({
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});

router.get(
  "/api/v1/institutions/:orgId/departments",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    const rows = await db.department.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { name: "asc" }, take: 200,
    });
    res.json({ items: rows.map(departmentDto) });
  }),
);

router.post(
  "/api/v1/institutions/:orgId/departments",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, crudHandlers("departments").perm);
    requireWritable(ctx);
    const body = parse(departmentBody, req.body);
    try {
      const row = await db.$transaction(async (tx) => {
        const created = await tx.department.create({
          data: {
            organizationId: ctx.organizationId,
            name: cleanText(body.name, 200), code: body.code,
            description: cleanText(body.description, 2000),
            headUserId: body.headUserId ?? null,
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole, action: "institution.department.create",
          targetType: "department", targetId: created.id, ...auditMeta(req),
        });
        return created;
      });
      res.status(201).json({ item: departmentDto(row) });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("DEPARTMENT_CODE_TAKEN", "Department code already exists in this institution.");
      }
      throw err;
    }
  }),
);

router.patch(
  "/api/v1/institutions/:orgId/departments/:departmentId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.departments.manage", {
      departmentId: idParam(req, "departmentId"),
    });
    requireWritable(ctx);
    const body = parse(departmentPatch, req.body);
    const existing = await db.department.findFirst({
      where: { id: idParam(req, "departmentId"), organizationId: ctx.organizationId },
    });
    if (!existing) throw new NotFoundError("DEPARTMENT_NOT_FOUND", "Department not found.");
    try {
      const row = await db.$transaction(async (tx) => {
        const updated = await tx.department.update({
          where: { id: existing.id },
          data: {
            ...(body.name !== undefined ? { name: cleanText(body.name, 200) } : {}),
            ...(body.code !== undefined ? { code: body.code } : {}),
            ...(body.description !== undefined
              ? { description: cleanText(body.description, 2000) }
              : {}),
            ...(body.headUserId !== undefined ? { headUserId: body.headUserId } : {}),
            ...(body.status ? { status: body.status } : {}),
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole, action: "institution.department.update",
          targetType: "department", targetId: existing.id, ...auditMeta(req),
        });
        return updated;
      });
      res.json({ item: departmentDto(row) });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("DEPARTMENT_CODE_TAKEN", "Department code already exists in this institution.");
      }
      throw err;
    }
  }),
);

router.delete(
  "/api/v1/institutions/:orgId/departments/:departmentId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.departments.manage");
    requireWritable(ctx);
    const existing = await db.department.findFirst({
      where: { id: idParam(req, "departmentId"), organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("DEPARTMENT_NOT_FOUND", "Department not found.");
    // Archive, never hard-delete: cohorts/programs keep their history.
    await db.$transaction(async (tx) => {
      await tx.department.update({
        where: { id: existing.id }, data: { status: "ARCHIVED" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.department.archive",
        targetType: "department", targetId: existing.id, ...auditMeta(req),
      });
    });
    res.json({ item: { id: existing.id, status: "ARCHIVED" } });
  }),
);

const programBody = z.object({
  name: z.string().min(2).max(200),
  departmentId: z.string().max(200).nullable().optional(),
  description: z.string().max(5000).optional().default(""),
  durationLabel: z.string().max(100).optional().default(""),
  coordinatorUserId: z.string().max(200).nullable().optional(),
  objectives: z.array(z.string().max(500)).max(20).optional().default([]),
});
const programPatch = programBody.partial().extend({
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});

router.get(
  "/api/v1/institutions/:orgId/programs",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    const rows = await db.academicProgram.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { name: "asc" }, take: 200,
    });
    res.json({ items: rows.map(programDto) });
  }),
);

router.post(
  "/api/v1/institutions/:orgId/programs",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.programs.manage", {
      departmentId: typeof req.body?.departmentId === "string"
        ? req.body.departmentId
        : undefined,
    });
    requireWritable(ctx);
    const body = parse(programBody, req.body);
    await validateInvitationScope(ctx.organizationId, {
      departmentId: body.departmentId,
    });
    const row = await db.$transaction(async (tx) => {
      const created = await tx.academicProgram.create({
        data: {
          organizationId: ctx.organizationId,
          departmentId: body.departmentId ?? null,
          name: cleanText(body.name, 200),
          description: cleanText(body.description),
          durationLabel: cleanText(body.durationLabel, 100),
          coordinatorUserId: body.coordinatorUserId ?? null,
          objectives: body.objectives.map((o) => cleanText(o, 500)),
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.program.create",
        targetType: "program", targetId: created.id, ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({ item: programDto(row) });
  }),
);

router.patch(
  "/api/v1/institutions/:orgId/programs/:programId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    const existing = await db.academicProgram.findFirst({
      where: { id: idParam(req, "programId"), organizationId: ctx.organizationId },
    });
    if (!existing) throw new NotFoundError("PROGRAM_NOT_FOUND", "Program not found.");
    requirePerm(ctx, "institution.programs.manage", {
      departmentId: existing.departmentId,
      programId: existing.id,
    });
    requireWritable(ctx);
    const body = parse(programPatch, req.body);
    await validateInvitationScope(ctx.organizationId, {
      departmentId: body.departmentId,
    });
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.academicProgram.update({
        where: { id: existing.id },
        data: {
          ...(body.name !== undefined ? { name: cleanText(body.name, 200) } : {}),
          ...(body.departmentId !== undefined ? { departmentId: body.departmentId } : {}),
          ...(body.description !== undefined
            ? { description: cleanText(body.description) }
            : {}),
          ...(body.durationLabel !== undefined
            ? { durationLabel: cleanText(body.durationLabel, 100) }
            : {}),
          ...(body.coordinatorUserId !== undefined
            ? { coordinatorUserId: body.coordinatorUserId }
            : {}),
          ...(body.objectives !== undefined
            ? { objectives: body.objectives.map((o) => cleanText(o, 500)) }
            : {}),
          ...(body.status ? { status: body.status } : {}),
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.program.update",
        targetType: "program", targetId: existing.id, ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: programDto(row) });
  }),
);

router.delete(
  "/api/v1/institutions/:orgId/programs/:programId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.programs.manage");
    requireWritable(ctx);
    const existing = await db.academicProgram.findFirst({
      where: { id: idParam(req, "programId"), organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("PROGRAM_NOT_FOUND", "Program not found.");
    await db.$transaction(async (tx) => {
      await tx.academicProgram.update({
        where: { id: existing.id }, data: { status: "ARCHIVED" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.program.archive",
        targetType: "program", targetId: existing.id, ...auditMeta(req),
      });
    });
    res.json({ item: { id: existing.id, status: "ARCHIVED" } });
  }),
);

const termBody = z.object({
  name: z.string().min(2).max(200),
  startsAt: dateSchema,
  endsAt: dateSchema,
  status: z.enum(["UPCOMING", "ACTIVE", "COMPLETED", "ARCHIVED"]).optional(),
});
const termPatch = termBody.partial();

router.get(
  "/api/v1/institutions/:orgId/terms",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    const rows = await db.academicTerm.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { startsAt: "asc" }, take: 200,
    });
    res.json({ items: rows.map(termDto) });
  }),
);

router.post(
  "/api/v1/institutions/:orgId/terms",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.terms.manage");
    requireWritable(ctx);
    const body = parse(termBody, req.body);
    if (new Date(body.endsAt) <= new Date(body.startsAt)) {
      throw new ValidationError("INVALID_TERM_RANGE", "Term endsAt must be after startsAt.");
    }
    const row = await db.$transaction(async (tx) => {
      const created = await tx.academicTerm.create({
        data: {
          organizationId: ctx.organizationId,
          name: cleanText(body.name, 200),
          startsAt: new Date(body.startsAt),
          endsAt: new Date(body.endsAt),
          status: body.status ?? "UPCOMING",
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.term.create",
        targetType: "term", targetId: created.id, ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({ item: termDto(row) });
  }),
);

router.patch(
  "/api/v1/institutions/:orgId/terms/:termId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.terms.manage");
    requireWritable(ctx);
    const body = parse(termPatch, req.body);
    const existing = await db.academicTerm.findFirst({
      where: { id: idParam(req, "termId"), organizationId: ctx.organizationId },
    });
    if (!existing) throw new NotFoundError("TERM_NOT_FOUND", "Term not found.");
    const startsAt = body.startsAt ? new Date(body.startsAt) : existing.startsAt;
    const endsAt = body.endsAt ? new Date(body.endsAt) : existing.endsAt;
    if (endsAt <= startsAt) {
      throw new ValidationError("INVALID_TERM_RANGE", "Term endsAt must be after startsAt.");
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.academicTerm.update({
        where: { id: existing.id },
        data: {
          ...(body.name !== undefined ? { name: cleanText(body.name, 200) } : {}),
          startsAt, endsAt,
          ...(body.status ? { status: body.status } : {}),
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.term.update",
        targetType: "term", targetId: existing.id, ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: termDto(row) });
  }),
);

router.delete(
  "/api/v1/institutions/:orgId/terms/:termId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.terms.manage");
    requireWritable(ctx);
    const existing = await db.academicTerm.findFirst({
      where: { id: idParam(req, "termId"), organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("TERM_NOT_FOUND", "Term not found.");
    await db.$transaction(async (tx) => {
      await tx.academicTerm.update({
        where: { id: existing.id }, data: { status: "ARCHIVED" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.term.archive",
        targetType: "term", targetId: existing.id, ...auditMeta(req),
      });
    });
    res.json({ item: { id: existing.id, status: "ARCHIVED" } });
  }),
);

// ---------------------------------------------------------------------------
// Cohorts
// ---------------------------------------------------------------------------

async function cohortCounts(cohortId: string) {
  const [students, staff] = await Promise.all([
    db.cohortMembership.count({
      where: { cohortId, role: "STUDENT", status: "ACTIVE" },
    }),
    db.cohortMembership.count({
      where: { cohortId, role: { not: "STUDENT" }, status: "ACTIVE" },
    }),
  ]);
  return { students, staff };
}

router.get(
  "/api/v1/institutions/:orgId/cohorts",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const departmentId =
      typeof req.query.departmentId === "string" ? req.query.departmentId : undefined;
    const programId =
      typeof req.query.programId === "string" ? req.query.programId : undefined;
    const rows = await db.cohort.findMany({
      where: {
        organizationId: ctx.organizationId,
        ...(status ? { status } : {}),
        ...(departmentId ? { departmentId } : {}),
        ...(programId ? { programId } : {}),
      },
      orderBy: { createdAt: "asc" }, take: 200,
    });
    // Students/observers only see cohorts they belong to; staff-rank
    // grants see their scoped cohorts (can() enforces both).
    const visible = rows.filter((c) =>
      can(ctx, "institution.cohorts.read", cohortScope(c)),
    );
    const items = [];
    for (const c of visible) {
      items.push(
        cohortDto(c, await cohortCounts(c.id), ctx.cohortRoles.get(c.id) ?? null),
      );
    }
    res.json({ items });
  }),
);

const cohortBody = z.object({
  name: z.string().min(2).max(200),
  code: z.string().min(1).max(60).regex(/^[A-Za-z0-9_-]+$/),
  description: z.string().max(5000).optional().default(""),
  departmentId: z.string().max(200).nullable().optional(),
  programId: z.string().max(200).nullable().optional(),
  termId: z.string().max(200).nullable().optional(),
  capacity: z.number().int().min(1).max(100_000).nullable().optional(),
  startsAt: optDate,
  endsAt: optDate,
  status: z.enum(COHORT_STATUSES).optional().default("DRAFT"),
});
const cohortPatch = cohortBody.partial().omit({ status: true });

async function validateCohortRefs(
  organizationId: string,
  refs: {
    departmentId?: string | null;
    programId?: string | null;
    termId?: string | null;
  },
) {
  await validateInvitationScope(organizationId, refs);
  if (refs.termId) {
    const term = await db.academicTerm.findFirst({
      where: { id: refs.termId, organizationId }, select: { id: true },
    });
    if (!term) {
      throw new ValidationError("INVALID_TERM", "Term does not belong to this institution.");
    }
  }
}

router.post(
  "/api/v1/institutions/:orgId/cohorts",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.cohorts.manage", {
      departmentId: typeof req.body?.departmentId === "string"
        ? req.body.departmentId
        : undefined,
      programId: typeof req.body?.programId === "string"
        ? req.body.programId
        : undefined,
    });
    requireWritable(ctx);
    const body = parse(cohortBody, req.body);
    await validateCohortRefs(ctx.organizationId, body);
    if (body.startsAt && body.endsAt && new Date(body.endsAt) < new Date(body.startsAt)) {
      throw new ValidationError("INVALID_COHORT_RANGE", "Cohort endsAt must not be before startsAt.");
    }
    try {
      const row = await db.$transaction(async (tx) => {
        const created = await tx.cohort.create({
          data: {
            organizationId: ctx.organizationId,
            departmentId: body.departmentId ?? null,
            programId: body.programId ?? null,
            termId: body.termId ?? null,
            name: cleanText(body.name, 200), code: body.code,
            description: cleanText(body.description),
            capacity: body.capacity ?? null,
            startsAt: body.startsAt ? new Date(body.startsAt) : null,
            endsAt: body.endsAt ? new Date(body.endsAt) : null,
            status: body.status,
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole, action: "institution.cohort.create",
          targetType: "cohort", targetId: created.id,
          metadata: { code: body.code, status: body.status }, ...auditMeta(req),
        });
        return created;
      });
      res.status(201).json({ item: cohortDto(row, { students: 0, staff: 0 }) });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("COHORT_CODE_TAKEN", "Cohort code already exists in this institution.");
      }
      throw err;
    }
  }),
);

async function loadCohortInOrg(ctx: InstitutionContext, cohortId: string) {
  const cohort = await db.cohort.findFirst({
    where: { id: cohortId, organizationId: ctx.organizationId },
  });
  if (!cohort) throw new NotFoundError("COHORT_NOT_FOUND", "Cohort not found.");
  return cohort;
}

router.get(
  "/api/v1/institutions/:orgId/cohorts/:cohortId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    const cohort = await loadCohortInOrg(ctx, idParam(req, "cohortId"));
    requirePerm(ctx, "institution.cohorts.read", cohortScope(cohort));
    res.json({
      item: cohortDto(
        cohort, await cohortCounts(cohort.id),
        ctx.cohortRoles.get(cohort.id) ?? null,
      ),
    });
  }),
);

// Compat alias for the retired cohorts stub: GET /cohorts/:id.
router.get(
  "/api/v1/cohorts/:cohortId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.cohorts.read", cohortScope(cohort));
    res.json({
      item: cohortDto(
        cohort, await cohortCounts(cohort.id),
        ctx.cohortRoles.get(cohort.id) ?? null,
      ),
    });
  }),
);

router.patch(
  "/api/v1/institutions/:orgId/cohorts/:cohortId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    const cohort = await loadCohortInOrg(ctx, idParam(req, "cohortId"));
    requirePerm(ctx, "institution.cohorts.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(cohortPatch, req.body);
    await validateCohortRefs(ctx.organizationId, body);
    try {
      const row = await db.$transaction(async (tx) => {
        const updated = await tx.cohort.update({
          where: { id: cohort.id },
          data: {
            ...(body.name !== undefined ? { name: cleanText(body.name, 200) } : {}),
            ...(body.code !== undefined ? { code: body.code } : {}),
            ...(body.description !== undefined
              ? { description: cleanText(body.description) }
              : {}),
            ...(body.departmentId !== undefined ? { departmentId: body.departmentId } : {}),
            ...(body.programId !== undefined ? { programId: body.programId } : {}),
            ...(body.termId !== undefined ? { termId: body.termId } : {}),
            ...(body.capacity !== undefined ? { capacity: body.capacity } : {}),
            ...(body.startsAt !== undefined
              ? { startsAt: body.startsAt ? new Date(body.startsAt) : null }
              : {}),
            ...(body.endsAt !== undefined
              ? { endsAt: body.endsAt ? new Date(body.endsAt) : null }
              : {}),
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole, action: "institution.cohort.update",
          targetType: "cohort", targetId: cohort.id, ...auditMeta(req),
        });
        return updated;
      });
      res.json({ item: cohortDto(row, await cohortCounts(row.id)) });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("COHORT_CODE_TAKEN", "Cohort code already exists in this institution.");
      }
      throw err;
    }
  }),
);

router.post(
  "/api/v1/institutions/:orgId/cohorts/:cohortId/transition",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    const cohort = await loadCohortInOrg(ctx, idParam(req, "cohortId"));
    requirePerm(ctx, "institution.cohorts.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(z.object({ status: z.enum(COHORT_STATUSES) }), req.body);
    if (!canTransitionCohort(cohort.status, body.status)) {
      throw new ConflictError(
        "INVALID_COHORT_TRANSITION",
        `Cohort cannot move from ${cohort.status} to ${body.status}.`,
      );
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.cohort.update({
        where: { id: cohort.id }, data: { status: body.status },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.cohort.transition",
        targetType: "cohort", targetId: cohort.id,
        metadata: { from: cohort.status, to: body.status }, ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: cohortDto(row, await cohortCounts(row.id)) });
  }),
);

router.post(
  "/api/v1/institutions/:orgId/cohorts/:cohortId/archive",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    const cohort = await loadCohortInOrg(ctx, idParam(req, "cohortId"));
    requirePerm(ctx, "institution.cohorts.manage", cohortScope(cohort));
    requireWritable(ctx);
    if (!canTransitionCohort(cohort.status, "ARCHIVED")) {
      throw new ConflictError(
        "INVALID_COHORT_TRANSITION",
        `Cohort in ${cohort.status} cannot be archived.`,
      );
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.cohort.update({
        where: { id: cohort.id }, data: { status: "ARCHIVED" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.cohort.archive",
        targetType: "cohort", targetId: cohort.id,
        metadata: { from: cohort.status }, ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: cohortDto(row, await cohortCounts(row.id)) });
  }),
);

// ---------------------------------------------------------------------------
// Cohort roster
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/cohorts/:cohortId/members",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.cohorts.read", cohortScope(cohort));
    const role = typeof req.query.role === "string" ? req.query.role : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const rows = await db.cohortMembership.findMany({
      where: {
        cohortId: cohort.id,
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
      take: 500,
    });
    const canSeeEmail = can(ctx, "institution.members.manage", cohortScope(cohort));
    res.json({
      items: rows.map((m) => ({
        id: m.id, cohortId: m.cohortId, userId: m.userId,
        name: m.user.name, email: canSeeEmail ? m.user.email : null,
        role: m.role, status: m.status,
        joinedAt: iso(m.joinedAt), completedAt: iso(m.completedAt),
      })),
      counts: await cohortCounts(cohort.id),
      capacity: cohort.capacity,
    });
  }),
);

const rosterAddBody = z.object({
  userId: z.string().min(1).max(200),
  role: roleSchema.default("STUDENT"),
});

router.post(
  "/api/v1/cohorts/:cohortId/members",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.cohorts.members.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(rosterAddBody, req.body);
    const actorRole = actorTopRole(ctx);
    if (body.role !== "STUDENT" && (!actorRole || !canGrantRole(actorRole, body.role))) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot assign a cohort role at or above your own rank.",
      );
    }
    if (body.role === "STUDENT" && !cohortAcceptsStudents(cohort.status)) {
      throw new ConflictError(
        "COHORT_NOT_ENROLLING",
        `Cohort is ${cohort.status}; students can join only when OPEN_FOR_ENROLLMENT or ACTIVE.`,
      );
    }
    if (body.role !== "STUDENT" && !cohortAcceptsStaff(cohort.status)) {
      throw new ConflictError(
        "COHORT_CLOSED",
        `Cohort is ${cohort.status}; staff cannot be added.`,
      );
    }
    const targetMember = await db.organizationMember.findFirst({
      where: {
        organizationId: ctx.organizationId, userId: body.userId,
        status: "active",
      },
      select: { id: true },
    });
    if (!targetMember) {
      throw new ValidationError(
        "NOT_INSTITUTION_MEMBER",
        "User must be an active institution member before joining a cohort. Invite them first.",
      );
    }
    const membership = await db.$transaction(async (tx) => {
      // Capacity check inside the transaction with a row lock on the
      // cohort so concurrent roster adds cannot overshoot capacity.
      await tx.$queryRaw`SELECT id FROM "Cohort" WHERE id = ${cohort.id} FOR UPDATE`;
      if (body.role === "STUDENT" && cohort.capacity !== null) {
        const activeStudents = await tx.cohortMembership.count({
          where: { cohortId: cohort.id, role: "STUDENT", status: "ACTIVE" },
        });
        const existing = await tx.cohortMembership.findUnique({
          where: { cohortId_userId: { cohortId: cohort.id, userId: body.userId } },
          select: { status: true, role: true },
        });
        const alreadyCounted =
          existing?.status === "ACTIVE" && existing.role === "STUDENT";
        if (!alreadyCounted && activeStudents >= cohort.capacity) {
          throw new ConflictError("COHORT_FULL", "This cohort has reached its capacity.");
        }
      }
      const row = await tx.cohortMembership.upsert({
        where: { cohortId_userId: { cohortId: cohort.id, userId: body.userId } },
        update: { role: body.role, status: "ACTIVE", completedAt: null },
        create: { cohortId: cohort.id, userId: body.userId, role: body.role },
      });
      if (body.role !== "STUDENT") {
        await tx.institutionRoleAssignment.upsert({
          where: {
            organizationId_userId_role_scopeType_scopeId: {
              organizationId: ctx.organizationId, userId: body.userId,
              role: body.role, scopeType: "COHORT", scopeId: cohort.id,
            },
          },
          update: { status: "ACTIVE", assignedById: req.user!.id },
          create: {
            organizationId: ctx.organizationId, userId: body.userId,
            role: body.role, scopeType: "COHORT", scopeId: cohort.id,
            assignedById: req.user!.id,
          },
        });
      }
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole, action: "institution.cohort.member.add",
        targetType: "cohort", targetId: cohort.id,
        metadata: { userId: body.userId, role: body.role }, ...auditMeta(req),
      });
      await notifyInstitution(tx, {
        userId: body.userId, type: "institution_cohort_joined",
        text: `You were added to cohort ${cohort.name}.`,
        href: `/institutions/${ctx.organizationId}/cohorts/${cohort.id}`,
        dedupeKey: `cohort:${cohort.id}:member:${body.userId}:${row.updatedAt.getTime()}`,
      });
      return row;
    });
    res.status(201).json({
      item: {
        id: membership.id, cohortId: membership.cohortId,
        userId: membership.userId, role: membership.role,
        status: membership.status, joinedAt: iso(membership.joinedAt),
      },
    });
  }),
);

const rosterPatchBody = z.object({
  role: roleSchema.optional(),
  status: z.enum(["ACTIVE", "WITHDRAWN", "COMPLETED", "TRANSFERRED"]).optional(),
  transferToCohortId: z.string().max(200).optional(),
});

router.patch(
  "/api/v1/cohorts/:cohortId/members/:membershipId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.cohorts.members.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(rosterPatchBody, req.body);
    const membership = await db.cohortMembership.findFirst({
      where: { id: idParam(req, "membershipId"), cohortId: cohort.id },
    });
    if (!membership) {
      throw new NotFoundError("MEMBERSHIP_NOT_FOUND", "Cohort membership not found.");
    }
    const actorRole = actorTopRole(ctx);
    if (body.role && body.role !== "STUDENT" && (!actorRole || !canGrantRole(actorRole, body.role))) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot assign a cohort role at or above your own rank.",
      );
    }
    let transferTarget = null;
    if (body.transferToCohortId) {
      transferTarget = await db.cohort.findFirst({
        where: {
          id: body.transferToCohortId,
          organizationId: ctx.organizationId,
        },
      });
      if (!transferTarget) {
        throw new ValidationError(
          "INVALID_COHORT",
          "Transfer target cohort does not belong to this institution.",
        );
      }
      requirePerm(ctx, "institution.cohorts.members.manage", cohortScope(transferTarget));
    }
    const result = await db.$transaction(async (tx) => {
      const nextStatus = body.transferToCohortId
        ? "TRANSFERRED"
        : (body.status ?? membership.status);
      const updated = await tx.cohortMembership.update({
        where: { id: membership.id },
        data: {
          ...(body.role ? { role: body.role } : {}),
          status: nextStatus,
          completedAt:
            nextStatus === "COMPLETED" ? new Date() : membership.completedAt,
        },
      });
      if (nextStatus !== "ACTIVE") {
        await tx.institutionRoleAssignment.updateMany({
          where: {
            organizationId: ctx.organizationId, userId: membership.userId,
            scopeType: "COHORT", scopeId: cohort.id,
          },
          data: { status: "REVOKED" },
        });
      }
      let transferred = null;
      if (transferTarget) {
        if (
          membership.role === "STUDENT" &&
          transferTarget.capacity !== null
        ) {
          await tx.$queryRaw`SELECT id FROM "Cohort" WHERE id = ${transferTarget.id} FOR UPDATE`;
          const activeStudents = await tx.cohortMembership.count({
            where: {
              cohortId: transferTarget.id, role: "STUDENT", status: "ACTIVE",
            },
          });
          if (activeStudents >= transferTarget.capacity) {
            throw new ConflictError(
              "COHORT_FULL",
              "The transfer target cohort has reached its capacity.",
            );
          }
        }
        transferred = await tx.cohortMembership.upsert({
          where: {
            cohortId_userId: {
              cohortId: transferTarget.id, userId: membership.userId,
            },
          },
          update: { role: membership.role, status: "ACTIVE", completedAt: null },
          create: {
            cohortId: transferTarget.id, userId: membership.userId,
            role: membership.role,
          },
        });
      }
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole, action: "institution.cohort.member.update",
        targetType: "cohort", targetId: cohort.id,
        metadata: {
          userId: membership.userId,
          role: updated.role, status: updated.status,
          transferToCohortId: body.transferToCohortId ?? null,
        },
        ...auditMeta(req),
      });
      return { updated, transferred };
    });
    res.json({
      item: {
        id: result.updated.id, cohortId: result.updated.cohortId,
        userId: result.updated.userId, role: result.updated.role,
        status: result.updated.status,
        ...(result.transferred
          ? { transferredToMembershipId: result.transferred.id }
          : {}),
      },
    });
  }),
);

router.delete(
  "/api/v1/cohorts/:cohortId/members/:membershipId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.cohorts.members.manage", cohortScope(cohort));
    requireWritable(ctx);
    const membership = await db.cohortMembership.findFirst({
      where: { id: idParam(req, "membershipId"), cohortId: cohort.id },
    });
    if (!membership) {
      throw new NotFoundError("MEMBERSHIP_NOT_FOUND", "Cohort membership not found.");
    }
    await db.$transaction(async (tx) => {
      await tx.cohortMembership.update({
        where: { id: membership.id }, data: { status: "WITHDRAWN" },
      });
      await tx.institutionRoleAssignment.updateMany({
        where: {
          organizationId: ctx.organizationId, userId: membership.userId,
          scopeType: "COHORT", scopeId: cohort.id,
        },
        data: { status: "REVOKED" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.cohort.member.withdraw",
        targetType: "cohort", targetId: cohort.id,
        metadata: { userId: membership.userId }, ...auditMeta(req),
      });
    });
    res.json({ item: { id: membership.id, status: "WITHDRAWN" } });
  }),
);

// ---------------------------------------------------------------------------
// Curriculum + progress
// ---------------------------------------------------------------------------

async function resolveCurriculumTitle(
  kind: string,
  refId: string,
): Promise<string> {
  if (kind === "LEARNING_PATH") {
    const row = await db.learningPath.findUnique({
      where: { id: refId }, select: { title: true },
    });
    if (row) return row.title;
  } else if (kind === "COURSE") {
    const row = await db.course.findUnique({
      where: { id: refId }, select: { title: true },
    });
    if (row) return row.title;
  } else if (kind === "TOPIC" || kind === "QUIZ") {
    const row = await db.topic.findUnique({
      where: { id: refId }, select: { title: true },
    });
    if (row) return row.title;
  } else if (kind === "PROJECT") {
    const row = await db.project.findUnique({
      where: { id: refId }, select: { title: true },
    });
    if (row) return row.title;
  } else if (kind === "RESOURCE") {
    const row = await db.resource.findUnique({
      where: { id: refId }, select: { title: true },
    });
    if (row) return row.title;
  }
  throw new ValidationError(
    "CURRICULUM_REF_NOT_FOUND",
    `No ${kind.toLowerCase().replace("_", " ")} exists with that id.`,
  );
}

router.get(
  "/api/v1/cohorts/:cohortId/curriculum",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.cohorts.read", cohortScope(cohort));
    const rows = await db.cohortCurriculum.findMany({
      where: { cohortId: cohort.id },
      orderBy: { position: "asc" }, take: 200,
    });
    res.json({ items: rows.map(curriculumDto) });
  }),
);

const curriculumBody = z.object({
  kind: z.enum(CURRICULUM_KINDS),
  refId: z.string().min(1).max(200),
  title: z.string().min(1).max(300).optional(),
  required: z.boolean().optional().default(true),
  position: z.number().int().min(0).max(10_000).optional(),
  startsAt: optDate,
  dueAt: optDate,
});

router.post(
  "/api/v1/cohorts/:cohortId/curriculum",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.curriculum.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(curriculumBody, req.body);
    const title = body.title
      ? cleanText(body.title, 300)
      : await resolveCurriculumTitle(body.kind, body.refId);
    if (body.title) await resolveCurriculumTitle(body.kind, body.refId);
    try {
      const row = await db.$transaction(async (tx) => {
        const position =
          body.position ??
          (await tx.cohortCurriculum.count({ where: { cohortId: cohort.id } }));
        const created = await tx.cohortCurriculum.create({
          data: {
            cohortId: cohort.id, kind: body.kind, refId: body.refId,
            title, required: body.required, position,
            startsAt: body.startsAt ? new Date(body.startsAt) : null,
            dueAt: body.dueAt ? new Date(body.dueAt) : null,
            assignedById: req.user!.id,
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole,
          action: "institution.cohort.curriculum.add",
          targetType: "cohort", targetId: cohort.id,
          metadata: { kind: body.kind, refId: body.refId }, ...auditMeta(req),
        });
        return created;
      });
      res.status(201).json({ item: curriculumDto(row) });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "CURRICULUM_DUPLICATE",
          "That item is already in this cohort's curriculum.",
        );
      }
      throw err;
    }
  }),
);

router.patch(
  "/api/v1/cohorts/:cohortId/curriculum/:curriculumId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.curriculum.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        title: z.string().min(1).max(300).optional(),
        required: z.boolean().optional(),
        position: z.number().int().min(0).max(10_000).optional(),
        startsAt: optDate,
        dueAt: optDate,
      }),
      req.body,
    );
    const existing = await db.cohortCurriculum.findFirst({
      where: { id: idParam(req, "curriculumId"), cohortId: cohort.id },
    });
    if (!existing) {
      throw new NotFoundError("CURRICULUM_NOT_FOUND", "Curriculum item not found.");
    }
    const row = await db.cohortCurriculum.update({
      where: { id: existing.id },
      data: {
        ...(body.title !== undefined ? { title: cleanText(body.title, 300) } : {}),
        ...(body.required !== undefined ? { required: body.required } : {}),
        ...(body.position !== undefined ? { position: body.position } : {}),
        ...(body.startsAt !== undefined
          ? { startsAt: body.startsAt ? new Date(body.startsAt) : null }
          : {}),
        ...(body.dueAt !== undefined
          ? { dueAt: body.dueAt ? new Date(body.dueAt) : null }
          : {}),
      },
    });
    res.json({ item: curriculumDto(row) });
  }),
);

router.delete(
  "/api/v1/cohorts/:cohortId/curriculum/:curriculumId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.curriculum.manage", cohortScope(cohort));
    requireWritable(ctx);
    const existing = await db.cohortCurriculum.findFirst({
      where: { id: idParam(req, "curriculumId"), cohortId: cohort.id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError("CURRICULUM_NOT_FOUND", "Curriculum item not found.");
    }
    await db.$transaction(async (tx) => {
      await tx.cohortCurriculum.delete({ where: { id: existing.id } });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.cohort.curriculum.remove",
        targetType: "cohort", targetId: cohort.id,
        metadata: { curriculumId: existing.id }, ...auditMeta(req),
      });
    });
    res.status(204).send();
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/progress",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    const scope = cohortScope(cohort);
    const isStaff = can(ctx, "institution.progress.read", scope);
    if (!isStaff) {
      requirePerm(ctx, "institution.progress.read.own", {
        ...scope, studentId: req.user!.id,
      });
    }
    const curriculum = await db.cohortCurriculum.findMany({
      where: { cohortId: cohort.id }, orderBy: { position: "asc" },
    });
    const students = await db.cohortMembership.findMany({
      where: {
        cohortId: cohort.id, role: "STUDENT", status: "ACTIVE",
        ...(isStaff ? {} : { userId: req.user!.id }),
      },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { joinedAt: "asc" }, take: 500,
    });
    const items = [];
    for (const student of students) {
      const progress = await curriculumProgressFor(student.userId, curriculum);
      items.push({
        student: { id: student.user.id, name: student.user.name },
        requiredPercent: progress.requiredPercent,
        items: progress.items,
      });
    }
    const percents = items
      .map((i) => i.requiredPercent)
      .filter((p): p is number => p !== null);
    res.json({
      cohortId: cohort.id,
      students: items,
      cohortAveragePercent:
        percents.length > 0
          ? Math.round((percents.reduce((a, b) => a + b, 0) / percents.length) * 100) / 100
          : null,
      smallGroup: students.length < ctx.settings.smallGroupThreshold,
    });
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/students/:studentId/progress",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    const studentId = idParam(req, "studentId");
    const scope = { ...cohortScope(cohort), studentId };
    if (!can(ctx, "institution.progress.read", scope)) {
      requirePerm(ctx, "institution.progress.read.own", scope);
    }
    const membership = await db.cohortMembership.findFirst({
      where: { cohortId: cohort.id, userId: studentId, role: "STUDENT" },
      include: { user: { select: { id: true, name: true } } },
    });
    if (!membership) {
      throw new NotFoundError("STUDENT_NOT_FOUND", "Student not found in this cohort.");
    }
    const curriculum = await db.cohortCurriculum.findMany({
      where: { cohortId: cohort.id }, orderBy: { position: "asc" },
    });
    const progress = await curriculumProgressFor(studentId, curriculum);
    res.json({
      item: {
        cohortId: cohort.id,
        student: { id: membership.user.id, name: membership.user.name },
        membershipStatus: membership.status,
        requiredPercent: progress.requiredPercent,
        items: progress.items,
      },
    });
  }),
);

router.get(
  "/api/v1/users/me/academic-progress",
  requireAuth,
  asyncHandler(async (req, res) => {
    const memberships = await db.cohortMembership.findMany({
      where: { userId: req.user!.id, role: "STUDENT", status: "ACTIVE" },
      include: {
        cohort: {
          select: {
            id: true, name: true, code: true, status: true,
            organizationId: true,
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });
    const items = [];
    for (const m of memberships) {
      const curriculum = await db.cohortCurriculum.findMany({
        where: { cohortId: m.cohortId }, orderBy: { position: "asc" },
      });
      const progress = await curriculumProgressFor(req.user!.id, curriculum);
      items.push({
        cohort: m.cohort,
        requiredPercent: progress.requiredPercent,
        items: progress.items,
      });
    }
    res.json({ items });
  }),
);

// ---------------------------------------------------------------------------
// Academic assignments + submissions
// ---------------------------------------------------------------------------

const assignmentBody = z.object({
  title: z.string().min(2).max(300),
  instructions: z.string().max(20_000).optional().default(""),
  type: z.enum(ASSIGNMENT_TYPES).optional().default("ASSIGNMENT"),
  categoryId: z.string().max(200).nullable().optional(),
  maxPoints: z.number().positive().max(10_000).optional().default(100),
  rubric: z
    .array(
      z.object({
        criterion: z.string().min(1).max(300),
        points: z.number().min(0).max(10_000),
        description: z.string().max(1000).optional().default(""),
      }).strict(),
    )
    .max(50)
    .nullable()
    .optional(),
  // QUIZ/PROJECT reference: {kind: "QUIZ"|"PROJECT", refId}. No answer
  // keys are accepted or stored; unknown keys are rejected.
  resources: z
    .object({
      kind: z.enum(["QUIZ", "PROJECT", "TOPIC", "RESOURCE"]).optional(),
      refId: z.string().max(200).optional(),
      links: z
        .array(
          z.object({
            label: z.string().min(1).max(200),
            url: z.string().min(1).max(1000),
          }).strict(),
        )
        .max(20)
        .optional(),
    })
    .strict()
    .nullable()
    .optional(),
  opensAt: optDate,
  dueAt: optDate,
  closesAt: optDate,
  latePolicy: z.enum(LATE_POLICIES).optional(),
});
const assignmentPatch = assignmentBody.partial();

function validateAssignmentWindow(body: {
  opensAt?: string | null;
  dueAt?: string | null;
  closesAt?: string | null;
}) {
  const opens = body.opensAt ? new Date(body.opensAt) : null;
  const due = body.dueAt ? new Date(body.dueAt) : null;
  const closes = body.closesAt ? new Date(body.closesAt) : null;
  if (opens && due && opens > due) {
    throw new ValidationError("INVALID_ASSIGNMENT_WINDOW", "opensAt must not be after dueAt.");
  }
  if (due && closes && due > closes) {
    throw new ValidationError("INVALID_ASSIGNMENT_WINDOW", "dueAt must not be after closesAt.");
  }
}

async function validateCategory(cohortId: string, categoryId?: string | null) {
  if (!categoryId) return;
  const category = await db.gradebookCategory.findFirst({
    where: { id: categoryId, cohortId }, select: { id: true },
  });
  if (!category) {
    throw new ValidationError(
      "INVALID_CATEGORY",
      "Gradebook category does not belong to this cohort.",
    );
  }
}

router.get(
  "/api/v1/cohorts/:cohortId/assignments",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.assignments.read", cohortScope(cohort));
    const isStaff = can(ctx, "institution.assignments.manage", cohortScope(cohort));
    const rows = await db.academicAssignment.findMany({
      where: {
        cohortId: cohort.id,
        ...(isStaff ? {} : { status: { in: ["PUBLISHED", "CLOSED"] } }),
      },
      orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
      take: 200,
    });
    const mySubmissions = await db.assignmentSubmission.findMany({
      where: {
        assignmentId: { in: rows.map((r) => r.id) },
        studentId: req.user!.id,
      },
      select: { assignmentId: true, status: true, submittedAt: true, isLate: true },
    });
    const subByAssignment = new Map(mySubmissions.map((s) => [s.assignmentId, s]));
    res.json({
      items: rows.map((a) => ({
        ...assignmentDto(a),
        mySubmission: subByAssignment.get(a.id)
          ? {
              status: subByAssignment.get(a.id)!.status,
              submittedAt: iso(subByAssignment.get(a.id)!.submittedAt),
              isLate: subByAssignment.get(a.id)!.isLate,
            }
          : null,
      })),
    });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/assignments",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.assignments.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(assignmentBody, req.body);
    validateAssignmentWindow(body);
    await validateCategory(cohort.id, body.categoryId);
    if (body.resources?.links) {
      for (const link of body.resources.links) assertSafeUrl(link.url, "resources.links.url");
    }
    const row = await db.$transaction(async (tx) => {
      const created = await tx.academicAssignment.create({
        data: {
          organizationId: ctx.organizationId, cohortId: cohort.id,
          categoryId: body.categoryId ?? null,
          createdById: req.user!.id,
          title: cleanText(body.title, 300),
          instructions: cleanText(body.instructions, 20_000),
          type: body.type, maxPoints: body.maxPoints,
          rubric: body.rubric ?? undefined,
          resources: body.resources ?? undefined,
          opensAt: body.opensAt ? new Date(body.opensAt) : null,
          dueAt: body.dueAt ? new Date(body.dueAt) : null,
          closesAt: body.closesAt ? new Date(body.closesAt) : null,
          latePolicy: body.latePolicy ?? ctx.settings.lateSubmissionDefault,
          status: "DRAFT",
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.assignment.create",
        targetType: "academic_assignment", targetId: created.id,
        metadata: { cohortId: cohort.id, type: body.type }, ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({ item: assignmentDto(row) });
  }),
);

async function loadAssignmentContext(assignmentId: string, userId: string) {
  const assignment = await db.academicAssignment.findUnique({
    where: { id: assignmentId },
    include: { cohort: true },
  });
  if (!assignment) {
    throw new NotFoundError("ASSIGNMENT_NOT_FOUND", "Assignment not found.");
  }
  const ctx = await loadInstitutionContext(assignment.organizationId, userId);
  return { assignment, cohort: assignment.cohort, ctx };
}

router.get(
  "/api/v1/academic-assignments/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { assignment, cohort, ctx } = await loadAssignmentContext(
      idParam(req, "id"), req.user!.id,
    );
    requirePerm(ctx, "institution.assignments.read", cohortScope(cohort));
    if (
      assignment.status === "DRAFT" &&
      !can(ctx, "institution.assignments.manage", cohortScope(cohort))
    ) {
      throw new NotFoundError("ASSIGNMENT_NOT_FOUND", "Assignment not found.");
    }
    const [mySubmission, myGrade, submissionCount] = await Promise.all([
      db.assignmentSubmission.findUnique({
        where: {
          assignmentId_studentId: {
            assignmentId: assignment.id, studentId: req.user!.id,
          },
        },
        include: { revisions: { orderBy: { versionNumber: "desc" }, take: 1 } },
      }),
      db.academicGrade.findUnique({
        where: {
          assignmentId_studentId: {
            assignmentId: assignment.id, studentId: req.user!.id,
          },
        },
      }),
      can(ctx, "institution.submissions.read", cohortScope(cohort))
        ? db.assignmentSubmission.count({ where: { assignmentId: assignment.id } })
        : Promise.resolve(null),
    ]);
    res.json({
      item: {
        ...assignmentDto(assignment),
        mySubmission: mySubmission
          ? {
              id: mySubmission.id, status: mySubmission.status,
              submittedAt: iso(mySubmission.submittedAt),
              isLate: mySubmission.isLate,
              currentRevision: mySubmission.revisions[0]
                ? {
                    versionNumber: mySubmission.revisions[0].versionNumber,
                    content: mySubmission.revisions[0].content,
                    attachmentRefs: mySubmission.revisions[0].attachmentRefs,
                    createdAt: iso(mySubmission.revisions[0].createdAt),
                  }
                : null,
            }
          : null,
        myGrade: myGrade ? gradeDtoForStudent(myGrade) : null,
        ...(submissionCount !== null ? { submissionCount } : {}),
      },
    });
  }),
);

router.patch(
  "/api/v1/academic-assignments/:id",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { assignment, cohort, ctx } = await loadAssignmentContext(
      idParam(req, "id"), req.user!.id,
    );
    requirePerm(ctx, "institution.assignments.manage", cohortScope(cohort));
    requireWritable(ctx);
    if (assignment.status === "ARCHIVED") {
      throw new ConflictError("ASSIGNMENT_ARCHIVED", "Archived assignments cannot be edited.");
    }
    const body = parse(assignmentPatch, req.body);
    validateAssignmentWindow({
      opensAt: body.opensAt !== undefined ? body.opensAt : iso(assignment.opensAt),
      dueAt: body.dueAt !== undefined ? body.dueAt : iso(assignment.dueAt),
      closesAt: body.closesAt !== undefined ? body.closesAt : iso(assignment.closesAt),
    });
    await validateCategory(cohort.id, body.categoryId);
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.academicAssignment.update({
        where: { id: assignment.id },
        data: {
          ...(body.title !== undefined ? { title: cleanText(body.title, 300) } : {}),
          ...(body.instructions !== undefined
            ? { instructions: cleanText(body.instructions, 20_000) }
            : {}),
          ...(body.type ? { type: body.type } : {}),
          ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
          ...(body.maxPoints !== undefined ? { maxPoints: body.maxPoints } : {}),
          ...(body.rubric !== undefined ? { rubric: body.rubric ?? undefined } : {}),
          ...(body.resources !== undefined
            ? { resources: body.resources ?? undefined }
            : {}),
          ...(body.opensAt !== undefined
            ? { opensAt: body.opensAt ? new Date(body.opensAt) : null }
            : {}),
          ...(body.dueAt !== undefined
            ? { dueAt: body.dueAt ? new Date(body.dueAt) : null }
            : {}),
          ...(body.closesAt !== undefined
            ? { closesAt: body.closesAt ? new Date(body.closesAt) : null }
            : {}),
          ...(body.latePolicy ? { latePolicy: body.latePolicy } : {}),
          version: { increment: 1 },
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.assignment.update",
        targetType: "academic_assignment", targetId: assignment.id,
        metadata: { version: updated.version }, ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: assignmentDto(row) });
  }),
);

async function assignmentTransition(
  req: Request,
  res: { json: (body: unknown) => void },
  to: "PUBLISHED" | "CLOSED",
) {
  const { assignment, cohort, ctx } = await loadAssignmentContext(
    idParam(req, "id"), req.user!.id,
  );
  requirePerm(ctx, "institution.assignments.manage", cohortScope(cohort));
  requireWritable(ctx);
  const allowedFrom = to === "PUBLISHED" ? ["DRAFT", "CLOSED"] : ["PUBLISHED"];
  if (!allowedFrom.includes(assignment.status)) {
    throw new ConflictError(
      "INVALID_ASSIGNMENT_TRANSITION",
      `Assignment in ${assignment.status} cannot become ${to}.`,
    );
  }
  const row = await db.$transaction(async (tx) => {
    const updated = await tx.academicAssignment.update({
      where: { id: assignment.id },
      data: { status: to, version: { increment: 1 } },
    });
    await auditInstitution(tx, {
      organizationId: ctx.organizationId, actorId: req.user!.id,
      actorRole: ctx.institutionRole,
      action: `institution.assignment.${to === "PUBLISHED" ? "publish" : "close"}`,
      targetType: "academic_assignment", targetId: assignment.id,
      metadata: { from: assignment.status, cohortId: cohort.id },
      ...auditMeta(req),
    });
    if (to === "PUBLISHED") {
      const students = await tx.cohortMembership.findMany({
        where: { cohortId: cohort.id, role: "STUDENT", status: "ACTIVE" },
        select: { userId: true }, take: 500,
      });
      for (const s of students) {
        await notifyInstitution(tx, {
          userId: s.userId, type: "institution_assignment_published",
          text: `New assignment in ${cohort.name}: ${assignment.title}`,
          href: `/institutions/${ctx.organizationId}/cohorts/${cohort.id}/assignments/${assignment.id}`,
          dedupeKey: `assignment:${assignment.id}:published:v${updated.version}:${s.userId}`,
        });
      }
    }
    return updated;
  });
  res.json({ item: assignmentDto(row) });
}

router.post(
  "/api/v1/academic-assignments/:id/publish",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => assignmentTransition(req, res, "PUBLISHED")),
);
router.post(
  "/api/v1/academic-assignments/:id/close",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => assignmentTransition(req, res, "CLOSED")),
);

const submissionBody = z.object({
  content: z
    .object({
      text: z.string().max(50_000).optional().default(""),
      links: z
        .array(
          z.object({
            label: z.string().min(1).max(200),
            url: z.string().min(1).max(1000),
          }).strict(),
        )
        .max(20)
        .optional()
        .default([]),
    })
    .strict(),
  attachmentRefs: z
    .array(
      z.object({
        label: z.string().min(1).max(200),
        url: z.string().min(1).max(1000),
      }).strict(),
    )
    .max(20)
    .optional(),
});

async function submitRevision(
  req: Request,
  assignmentId: string,
  body: z.infer<typeof submissionBody>,
) {
  const { assignment, cohort, ctx } = await loadAssignmentContext(
    assignmentId, req.user!.id,
  );
  requirePerm(ctx, "institution.submissions.submit", {
    ...cohortScope(cohort), studentId: req.user!.id,
  });
  requireWritable(ctx);
  const membership = await db.cohortMembership.findFirst({
    where: {
      cohortId: cohort.id, userId: req.user!.id,
      role: "STUDENT", status: "ACTIVE",
    },
    select: { id: true },
  });
  if (!membership) {
    throw new ForbiddenError(
      "NOT_COHORT_STUDENT",
      "Only active students of this cohort can submit.",
    );
  }
  const decision = submissionDecision({
    status: assignment.status,
    opensAt: assignment.opensAt, dueAt: assignment.dueAt,
    closesAt: assignment.closesAt,
    latePolicy: assignment.latePolicy as never,
  });
  if (!decision.ok) throw new ConflictError(decision.code, decision.message);
  for (const link of body.content.links) assertSafeUrl(link.url, "content.links.url");
  for (const ref of body.attachmentRefs ?? []) assertSafeUrl(ref.url, "attachmentRefs.url");
  if (!body.content.text.trim() && body.content.links.length === 0 && !(body.attachmentRefs?.length)) {
    throw new ValidationError(
      "EMPTY_SUBMISSION",
      "Submission needs text, a link, or an attachment reference.",
    );
  }
  return db.$transaction(async (tx) => {
    const now = new Date();
    const submission = await tx.assignmentSubmission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: assignment.id, studentId: req.user!.id,
        },
      },
      update: {
        status: decision.isLate ? "LATE" : "SUBMITTED",
        submittedAt: now, isLate: decision.isLate,
      },
      create: {
        assignmentId: assignment.id, studentId: req.user!.id,
        status: decision.isLate ? "LATE" : "SUBMITTED",
        submittedAt: now, isLate: decision.isLate,
      },
    });
    const last = await tx.assignmentSubmissionRevision.findFirst({
      where: { submissionId: submission.id },
      orderBy: { versionNumber: "desc" },
      select: { versionNumber: true },
    });
    const revision = await tx.assignmentSubmissionRevision.create({
      data: {
        submissionId: submission.id,
        versionNumber: (last?.versionNumber ?? 0) + 1,
        content: body.content,
        attachmentRefs: body.attachmentRefs ?? undefined,
      },
    });
    const updated = await tx.assignmentSubmission.update({
      where: { id: submission.id },
      data: { currentRevisionId: revision.id },
    });
    // A fresh submission after grading returns the cell to SUBMITTED
    // only when it was not yet released; released grades stand until
    // staff revise them (grade history is append-only).
    await tx.academicGrade.updateMany({
      where: {
        assignmentId: assignment.id, studentId: req.user!.id,
        status: { in: ["UNGRADED", "MISSING"] },
      },
      data: { status: "SUBMITTED", submissionId: submission.id },
    });
    await auditInstitution(tx, {
      organizationId: ctx.organizationId, actorId: req.user!.id,
      actorRole: "STUDENT", action: "institution.submission.submit",
      targetType: "assignment_submission", targetId: submission.id,
      metadata: {
        assignmentId: assignment.id, cohortId: cohort.id,
        versionNumber: revision.versionNumber, isLate: decision.isLate,
      },
      ...auditMeta(req),
    });
    return { submission: updated, revision, cohort, ctx, assignment };
  });
}

router.post(
  "/api/v1/academic-assignments/:id/submissions",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const body = parse(submissionBody, req.body);
    const { submission, revision } = await submitRevision(
      req, idParam(req, "id"), body,
    );
    res.status(201).json({
      item: {
        id: submission.id, assignmentId: submission.assignmentId,
        studentId: submission.studentId, status: submission.status,
        submittedAt: iso(submission.submittedAt), isLate: submission.isLate,
        currentRevision: {
          id: revision.id, versionNumber: revision.versionNumber,
          content: revision.content,
          attachmentRefs: revision.attachmentRefs,
          createdAt: iso(revision.createdAt),
        },
      },
    });
  }),
);

router.get(
  "/api/v1/academic-assignments/:id/submissions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { assignment, cohort, ctx } = await loadAssignmentContext(
      idParam(req, "id"), req.user!.id,
    );
    requirePerm(ctx, "institution.submissions.read", cohortScope(cohort));
    const rows = await db.assignmentSubmission.findMany({
      where: { assignmentId: assignment.id },
      include: {
        student: { select: { id: true, name: true } },
        revisions: { orderBy: { versionNumber: "desc" }, take: 1 },
        grade: true,
      },
      orderBy: { submittedAt: "asc" }, take: 500,
    });
    res.json({
      items: rows.map((s) => ({
        id: s.id, assignmentId: s.assignmentId,
        student: s.student, status: s.status,
        submittedAt: iso(s.submittedAt), isLate: s.isLate,
        revisionCount: undefined,
        currentRevision: s.revisions[0]
          ? {
              versionNumber: s.revisions[0].versionNumber,
              content: s.revisions[0].content,
              attachmentRefs: s.revisions[0].attachmentRefs,
              createdAt: iso(s.revisions[0].createdAt),
            }
          : null,
        grade: s.grade ? gradeDtoForStaff(s.grade) : null,
      })),
    });
  }),
);

async function loadSubmissionContext(submissionId: string, userId: string) {
  const submission = await db.assignmentSubmission.findUnique({
    where: { id: submissionId },
    include: {
      assignment: { include: { cohort: true } },
      revisions: { orderBy: { versionNumber: "asc" } },
      grade: true,
      student: { select: { id: true, name: true } },
    },
  });
  if (!submission) {
    throw new NotFoundError("SUBMISSION_NOT_FOUND", "Submission not found.");
  }
  const ctx = await loadInstitutionContext(
    submission.assignment.organizationId, userId,
  );
  return {
    submission, assignment: submission.assignment,
    cohort: submission.assignment.cohort, ctx,
  };
}

router.get(
  "/api/v1/academic-submissions/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { submission, cohort, ctx } = await loadSubmissionContext(
      idParam(req, "id"), req.user!.id,
    );
    const isOwner = submission.studentId === req.user!.id;
    const isStaff = can(ctx, "institution.submissions.read", cohortScope(cohort));
    if (!isOwner && !isStaff) {
      // Private: other students cannot confirm a submission exists.
      throw new NotFoundError("SUBMISSION_NOT_FOUND", "Submission not found.");
    }
    res.json({
      item: {
        id: submission.id, assignmentId: submission.assignmentId,
        student: submission.student, status: submission.status,
        submittedAt: iso(submission.submittedAt), isLate: submission.isLate,
        revisions: submission.revisions.map((r) => ({
          id: r.id, versionNumber: r.versionNumber, content: r.content,
          attachmentRefs: r.attachmentRefs, createdAt: iso(r.createdAt),
        })),
        grade: submission.grade
          ? isStaff && !isOwner
            ? gradeDtoForStaff(submission.grade)
            : gradeDtoForStudent(submission.grade)
          : null,
      },
    });
  }),
);

router.post(
  "/api/v1/academic-submissions/:id/revisions",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { submission } = await loadSubmissionContext(
      idParam(req, "id"), req.user!.id,
    );
    if (submission.studentId !== req.user!.id) {
      throw new NotFoundError("SUBMISSION_NOT_FOUND", "Submission not found.");
    }
    const body = parse(submissionBody, req.body);
    const result = await submitRevision(req, submission.assignmentId, body);
    res.status(201).json({
      item: {
        id: result.submission.id, status: result.submission.status,
        submittedAt: iso(result.submission.submittedAt),
        isLate: result.submission.isLate,
        currentRevision: {
          id: result.revision.id,
          versionNumber: result.revision.versionNumber,
          content: result.revision.content,
          attachmentRefs: result.revision.attachmentRefs,
          createdAt: iso(result.revision.createdAt),
        },
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Gradebook categories + grades
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/cohorts/:cohortId/gradebook/categories",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.cohorts.read", cohortScope(cohort));
    const rows = await db.gradebookCategory.findMany({
      where: { cohortId: cohort.id }, orderBy: { position: "asc" },
    });
    res.json({
      items: rows.map((c) => ({
        id: c.id, cohortId: c.cohortId, name: c.name,
        weight: c.weight, position: c.position,
      })),
    });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/gradebook/categories",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.grades.write", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        name: z.string().min(1).max(200),
        weight: z.number().min(0).max(100),
        position: z.number().int().min(0).max(10_000).optional(),
      }),
      req.body,
    );
    try {
      const row = await db.$transaction(async (tx) => {
        const position =
          body.position ??
          (await tx.gradebookCategory.count({ where: { cohortId: cohort.id } }));
        const created = await tx.gradebookCategory.create({
          data: {
            cohortId: cohort.id, name: cleanText(body.name, 200),
            weight: body.weight, position,
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole,
          action: "institution.gradebook.category.create",
          targetType: "cohort", targetId: cohort.id,
          metadata: { categoryId: created.id, weight: body.weight },
          ...auditMeta(req),
        });
        return created;
      });
      res.status(201).json({
        item: {
          id: row.id, cohortId: row.cohortId, name: row.name,
          weight: row.weight, position: row.position,
        },
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("CATEGORY_NAME_TAKEN", "A category with that name already exists in this cohort.");
      }
      throw err;
    }
  }),
);

router.patch(
  "/api/v1/cohorts/:cohortId/gradebook/categories/:categoryId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.grades.write", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        name: z.string().min(1).max(200).optional(),
        weight: z.number().min(0).max(100).optional(),
        position: z.number().int().min(0).max(10_000).optional(),
      }),
      req.body,
    );
    const existing = await db.gradebookCategory.findFirst({
      where: { id: idParam(req, "categoryId"), cohortId: cohort.id },
    });
    if (!existing) throw new NotFoundError("CATEGORY_NOT_FOUND", "Category not found.");
    try {
      const row = await db.gradebookCategory.update({
        where: { id: existing.id },
        data: {
          ...(body.name !== undefined ? { name: cleanText(body.name, 200) } : {}),
          ...(body.weight !== undefined ? { weight: body.weight } : {}),
          ...(body.position !== undefined ? { position: body.position } : {}),
        },
      });
      res.json({
        item: {
          id: row.id, cohortId: row.cohortId, name: row.name,
          weight: row.weight, position: row.position,
        },
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("CATEGORY_NAME_TAKEN", "A category with that name already exists in this cohort.");
      }
      throw err;
    }
  }),
);

router.delete(
  "/api/v1/cohorts/:cohortId/gradebook/categories/:categoryId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.grades.write", cohortScope(cohort));
    requireWritable(ctx);
    const existing = await db.gradebookCategory.findFirst({
      where: { id: idParam(req, "categoryId"), cohortId: cohort.id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("CATEGORY_NOT_FOUND", "Category not found.");
    await db.$transaction(async (tx) => {
      await tx.gradebookCategory.delete({ where: { id: existing.id } });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.gradebook.category.delete",
        targetType: "cohort", targetId: cohort.id,
        metadata: { categoryId: existing.id }, ...auditMeta(req),
      });
    });
    res.status(204).send();
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/gradebook",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    const scope = cohortScope(cohort);
    if (can(ctx, "institution.grades.read", scope)) {
      const book = await gradebookFor(cohort.id, ctx.settings);
      res.json({ cohortId: cohort.id, view: "staff", ...book });
      return;
    }
    requirePerm(ctx, "institution.grades.read.own", {
      ...scope, studentId: req.user!.id,
    });
    const book = await gradebookFor(cohort.id, ctx.settings, req.user!.id);
    // Student view: unreleased cells lose points/feedback entirely and
    // the total counts RELEASED grades only.
    const mine = book.students[0];
    const releasedCells = (mine?.cells ?? []).map((cell) =>
      cell.status === "RELEASED"
        ? cell
        : { ...cell, pointsAwarded: null },
    );
    res.json({
      cohortId: cohort.id,
      view: "student",
      assignments: book.assignments,
      categories: book.categories,
      missingGradePolicy: book.missingGradePolicy,
      students: mine ? [{ ...mine, cells: releasedCells }] : [],
      note: "Totals count released grades only; unreleased grades are hidden until staff release them.",
    });
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/gradebook/students/:studentId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    const studentId = idParam(req, "studentId");
    const scope = { ...cohortScope(cohort), studentId };
    const isStaff = can(ctx, "institution.grades.read", scope);
    if (!isStaff) requirePerm(ctx, "institution.grades.read.own", scope);
    const book = await gradebookFor(cohort.id, ctx.settings, studentId);
    if (book.students.length === 0) {
      throw new NotFoundError("STUDENT_NOT_FOUND", "Student not found in this cohort.");
    }
    const { categories: categoryResults, ...row } = book.students[0];
    res.json({
      item: {
        cohortId: cohort.id,
        view: isStaff ? "staff" : "student",
        assignments: book.assignments,
        categories: book.categories,
        categoryResults,
        missingGradePolicy: book.missingGradePolicy,
        ...row,
        cells: isStaff
          ? row.cells
          : row.cells.map((cell) =>
              cell.status === "RELEASED"
                ? cell
                : { ...cell, pointsAwarded: null },
            ),
      },
    });
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/gradebook/export.csv",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.reports.export", cohortScope(cohort));
    const book = await gradebookFor(cohort.id, ctx.settings);
    await db.$transaction(async (tx) => {
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.gradebook.export",
        targetType: "cohort", targetId: cohort.id,
        metadata: { students: book.students.length }, ...auditMeta(req),
      });
    });
    const headers = [
      "student_id", "student_name",
      ...book.assignments.map((a) => `${a.title} (${a.maxPoints})`),
      "total_percent", "counted_cells", "missing_cells", "pending_cells",
    ];
    const rows = book.students.map((s) => [
      s.student.id, s.student.name,
      ...s.cells.map((c) =>
        c.pointsAwarded !== null ? c.pointsAwarded : c.status,
      ),
      s.totalPercent ?? "", s.countedCells, s.missingCells, s.pendingCells,
    ]);
    res
      .type("text/csv")
      .setHeader(
        "Content-Disposition",
        `attachment; filename="gradebook-${cohort.code}.csv"`,
      )
      .send(toCsv(headers, rows));
  }),
);

const gradeBody = z.object({
  pointsAwarded: z.number().min(0).max(10_000).nullable().optional(),
  status: z
    .enum(["UNGRADED", "MISSING", "SUBMITTED", "EXCUSED", "GRADED"])
    .optional(),
  feedback: z.string().max(10_000).optional(),
  release: z.boolean().optional().default(false),
  reason: z.string().max(2000).optional(),
});

router.put(
  "/api/v1/academic-submissions/:id/grade",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { submission, assignment, cohort, ctx } =
      await loadSubmissionContext(idParam(req, "id"), req.user!.id);
    requirePerm(ctx, "institution.grades.write", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(gradeBody, req.body);
    if (body.release) {
      requirePerm(ctx, "institution.grades.release", cohortScope(cohort));
    }
    const status =
      body.status ??
      (body.pointsAwarded !== undefined && body.pointsAwarded !== null
        ? "GRADED"
        : undefined);
    if (!status && body.feedback === undefined) {
      throw new ValidationError(
        "GRADE_INPUT_REQUIRED",
        "Provide pointsAwarded, a status, or feedback.",
      );
    }
    if (
      (status === "GRADED" || body.release) &&
      (body.pointsAwarded === undefined || body.pointsAwarded === null)
    ) {
      throw new ValidationError(
        "POINTS_REQUIRED",
        "Graded/released grades need pointsAwarded.",
      );
    }
    if (
      body.pointsAwarded !== undefined &&
      body.pointsAwarded !== null &&
      body.pointsAwarded > assignment.maxPoints
    ) {
      throw new ValidationError(
        "POINTS_ABOVE_MAX",
        `pointsAwarded cannot exceed maxPoints (${assignment.maxPoints}).`,
      );
    }
    const autoRelease =
      body.release ||
      (ctx.settings.gradeReleasePolicy === "auto" && status === "GRADED");
    if (autoRelease && status === "GRADED") {
      requirePerm(ctx, "institution.grades.release", cohortScope(cohort));
    }
    const finalStatus = autoRelease && status === "GRADED" ? "RELEASED" : status;
    const grade = await db.$transaction(async (tx) => {
      const existing = await tx.academicGrade.findUnique({
        where: {
          assignmentId_studentId: {
            assignmentId: assignment.id, studentId: submission.studentId,
          },
        },
      });
      const points =
        finalStatus === "GRADED" || finalStatus === "RELEASED"
          ? (body.pointsAwarded ?? existing?.pointsAwarded ?? null)
          : null;
      const row = existing
        ? await tx.academicGrade.update({
            where: { id: existing.id },
            data: {
              submissionId: submission.id,
              gradedById: req.user!.id,
              ...(finalStatus ? { status: finalStatus } : {}),
              ...(finalStatus ? { pointsAwarded: points } : {}),
              ...(body.feedback !== undefined
                ? { feedback: cleanText(body.feedback, 10_000) }
                : {}),
              ...(finalStatus === "RELEASED" && existing.status !== "RELEASED"
                ? { releasedAt: new Date() }
                : {}),
              version: { increment: 1 },
            },
          })
        : await tx.academicGrade.create({
            data: {
              assignmentId: assignment.id,
              studentId: submission.studentId,
              submissionId: submission.id,
              gradedById: req.user!.id,
              status: finalStatus ?? "SUBMITTED",
              pointsAwarded: points,
              feedback: cleanText(body.feedback ?? "", 10_000),
              releasedAt: finalStatus === "RELEASED" ? new Date() : null,
            },
          });
      await tx.gradeRevision.create({
        data: {
          gradeId: row.id,
          previousValue: existing
            ? {
                status: existing.status,
                pointsAwarded: existing.pointsAwarded,
                version: existing.version,
              }
            : { status: null, pointsAwarded: null, version: 0 },
          updatedValue: {
            status: row.status, pointsAwarded: row.pointsAwarded,
            version: row.version,
          },
          reason: cleanText(body.reason ?? "", 2000),
          changedById: req.user!.id,
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.grade.write",
        targetType: "academic_grade", targetId: row.id,
        metadata: {
          assignmentId: assignment.id, cohortId: cohort.id,
          status: row.status,
        },
        ...auditMeta(req),
      });
      if (row.status === "RELEASED" && existing?.status !== "RELEASED") {
        await notifyInstitution(tx, {
          userId: submission.studentId, type: "institution_grade_released",
          text: `A grade was released for ${assignment.title} in ${cohort.name}.`,
          href: `/institutions/${ctx.organizationId}/cohorts/${cohort.id}/assignments/${assignment.id}`,
          dedupeKey: `grade:${row.id}:released:v${row.version}`,
        });
      }
      return row;
    });
    res.json({ item: gradeDtoForStaff(grade) });
  }),
);

async function loadGradeContext(gradeId: string, userId: string) {
  const grade = await db.academicGrade.findUnique({
    where: { id: gradeId },
    include: { assignment: { include: { cohort: true } } },
  });
  if (!grade) throw new NotFoundError("GRADE_NOT_FOUND", "Grade not found.");
  const ctx = await loadInstitutionContext(
    grade.assignment.organizationId, userId,
  );
  return { grade, assignment: grade.assignment, cohort: grade.assignment.cohort, ctx };
}

router.post(
  "/api/v1/academic-grades/:id/release",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { grade, assignment, cohort, ctx } = await loadGradeContext(
      idParam(req, "id"), req.user!.id,
    );
    requirePerm(ctx, "institution.grades.release", cohortScope(cohort));
    requireWritable(ctx);
    if (grade.status === "RELEASED") {
      res.json({ item: gradeDtoForStaff(grade), idempotent: true });
      return;
    }
    if (grade.status !== "GRADED" || grade.pointsAwarded === null) {
      throw new ConflictError(
        "GRADE_NOT_RELEASABLE",
        "Only a graded cell with points can be released.",
      );
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.academicGrade.update({
        where: { id: grade.id },
        data: {
          status: "RELEASED", releasedAt: new Date(),
          version: { increment: 1 },
        },
      });
      await tx.gradeRevision.create({
        data: {
          gradeId: grade.id,
          previousValue: { status: grade.status, pointsAwarded: grade.pointsAwarded, version: grade.version },
          updatedValue: { status: "RELEASED", pointsAwarded: grade.pointsAwarded, version: updated.version },
          reason: "Released to student",
          changedById: req.user!.id,
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.grade.release",
        targetType: "academic_grade", targetId: grade.id,
        metadata: { assignmentId: assignment.id, cohortId: cohort.id },
        ...auditMeta(req),
      });
      await notifyInstitution(tx, {
        userId: grade.studentId, type: "institution_grade_released",
        text: `A grade was released for ${assignment.title} in ${cohort.name}.`,
        href: `/institutions/${ctx.organizationId}/cohorts/${cohort.id}/assignments/${assignment.id}`,
        dedupeKey: `grade:${grade.id}:released:v${updated.version}`,
      });
      return updated;
    });
    res.json({ item: gradeDtoForStaff(row) });
  }),
);

router.post(
  "/api/v1/academic-grades/:id/revise",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { grade, assignment, cohort, ctx } = await loadGradeContext(
      idParam(req, "id"), req.user!.id,
    );
    requirePerm(ctx, "institution.grades.write", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        pointsAwarded: z.number().min(0).max(10_000).nullable().optional(),
        status: z
          .enum(["UNGRADED", "MISSING", "SUBMITTED", "EXCUSED", "GRADED", "RELEASED"])
          .optional(),
        feedback: z.string().max(10_000).optional(),
        reason: z.string().min(3).max(2000),
      }),
      req.body,
    );
    if (
      body.pointsAwarded !== undefined &&
      body.pointsAwarded !== null &&
      body.pointsAwarded > assignment.maxPoints
    ) {
      throw new ValidationError(
        "POINTS_ABOVE_MAX",
        `pointsAwarded cannot exceed maxPoints (${assignment.maxPoints}).`,
      );
    }
    const nextStatus = body.status ?? grade.status;
    if (nextStatus === "RELEASED" && grade.status !== "RELEASED") {
      requirePerm(ctx, "institution.grades.release", cohortScope(cohort));
    }
    const nextPoints =
      nextStatus === "GRADED" || nextStatus === "RELEASED"
        ? (body.pointsAwarded ?? grade.pointsAwarded)
        : null;
    if (
      (nextStatus === "GRADED" || nextStatus === "RELEASED") &&
      nextPoints === null
    ) {
      throw new ValidationError("POINTS_REQUIRED", "Graded/released grades need pointsAwarded.");
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.academicGrade.update({
        where: { id: grade.id },
        data: {
          status: nextStatus,
          pointsAwarded: nextPoints,
          gradedById: req.user!.id,
          ...(body.feedback !== undefined
            ? { feedback: cleanText(body.feedback, 10_000) }
            : {}),
          ...(nextStatus === "RELEASED" && grade.status !== "RELEASED"
            ? { releasedAt: new Date() }
            : {}),
          version: { increment: 1 },
        },
      });
      await tx.gradeRevision.create({
        data: {
          gradeId: grade.id,
          previousValue: { status: grade.status, pointsAwarded: grade.pointsAwarded, version: grade.version },
          updatedValue: { status: updated.status, pointsAwarded: updated.pointsAwarded, version: updated.version },
          reason: cleanText(body.reason, 2000),
          changedById: req.user!.id,
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.grade.revise",
        targetType: "academic_grade", targetId: grade.id,
        metadata: { assignmentId: assignment.id, cohortId: cohort.id, status: updated.status },
        ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: gradeDtoForStaff(row) });
  }),
);

router.get(
  "/api/v1/academic-grades/:id/history",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { grade, cohort, ctx } = await loadGradeContext(
      idParam(req, "id"), req.user!.id,
    );
    const isStaff = can(ctx, "institution.grades.read", cohortScope(cohort));
    if (!isStaff && grade.studentId !== req.user!.id) {
      throw new NotFoundError("GRADE_NOT_FOUND", "Grade not found.");
    }
    const revisions = await db.gradeRevision.findMany({
      where: { gradeId: grade.id },
      orderBy: { createdAt: "asc" }, take: 200,
    });
    res.json({
      item: {
        grade: isStaff ? gradeDtoForStaff(grade) : gradeDtoForStudent(grade),
        // Students see only revisions that were visible to them
        // (released states); staff see the full append-only history.
        revisions: revisions
          .filter(
            (r) =>
              isStaff ||
              (r.updatedValue as { status?: string })?.status === "RELEASED",
          )
          .map((r) => ({
            id: r.id,
            previousValue: isStaff ? r.previousValue : undefined,
            updatedValue: r.updatedValue,
            reason: isStaff ? r.reason : "",
            changedById: isStaff ? r.changedById : null,
            createdAt: iso(r.createdAt),
          })),
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/cohorts/:cohortId/attendance/sessions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.attendance.read", cohortScope(cohort));
    const rows = await db.attendanceSession.findMany({
      where: { cohortId: cohort.id },
      orderBy: { startsAt: "desc" }, take: 200,
    });
    res.json({
      items: rows.map((s) => ({
        id: s.id, cohortId: s.cohortId, title: s.title,
        startsAt: iso(s.startsAt), endsAt: iso(s.endsAt), status: s.status,
        createdById: s.createdById,
      })),
    });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/attendance/sessions",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.attendance.write", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        title: z.string().min(1).max(300),
        startsAt: dateSchema,
        endsAt: dateSchema,
        status: z.enum(["SCHEDULED", "OPEN", "CLOSED"]).optional().default("OPEN"),
      }),
      req.body,
    );
    if (new Date(body.endsAt) <= new Date(body.startsAt)) {
      throw new ValidationError("INVALID_SESSION_RANGE", "Session endsAt must be after startsAt.");
    }
    const row = await db.$transaction(async (tx) => {
      const created = await tx.attendanceSession.create({
        data: {
          cohortId: cohort.id, title: cleanText(body.title, 300),
          startsAt: new Date(body.startsAt), endsAt: new Date(body.endsAt),
          status: body.status, createdById: req.user!.id,
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.attendance.session.create",
        targetType: "attendance_session", targetId: created.id,
        metadata: { cohortId: cohort.id }, ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({
      item: {
        id: row.id, cohortId: row.cohortId, title: row.title,
        startsAt: iso(row.startsAt), endsAt: iso(row.endsAt),
        status: row.status, createdById: row.createdById,
      },
    });
  }),
);

router.put(
  "/api/v1/attendance-sessions/:id/records",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const session = await db.attendanceSession.findUnique({
      where: { id: idParam(req, "id") },
      include: { cohort: true },
    });
    if (!session) {
      throw new NotFoundError("SESSION_NOT_FOUND", "Attendance session not found.");
    }
    const ctx = await loadInstitutionContext(
      session.cohort.organizationId, req.user!.id,
    );
    requirePerm(ctx, "institution.attendance.write", cohortScope(session.cohort));
    requireWritable(ctx);
    if (session.status === "CANCELLED") {
      throw new ConflictError("SESSION_CANCELLED", "Cancelled sessions cannot take attendance.");
    }
    const body = parse(
      z.object({
        records: z
          .array(
            z.object({
              studentId: z.string().min(1).max(200),
              status: z.enum(ATTENDANCE_STATUSES),
            }).strict(),
          )
          .min(1)
          .max(500),
        closeSession: z.boolean().optional().default(false),
      }),
      req.body,
    );
    const studentIds = new Set(
      (
        await db.cohortMembership.findMany({
          where: {
            cohortId: session.cohortId, role: "STUDENT", status: "ACTIVE",
          },
          select: { userId: true },
        })
      ).map((m) => m.userId),
    );
    const invalid = body.records.filter((r) => !studentIds.has(r.studentId));
    if (invalid.length > 0) {
      throw new ValidationError(
        "NOT_COHORT_STUDENT",
        "Some records reference users who are not active students of this cohort.",
        { studentIds: invalid.map((r) => r.studentId) },
      );
    }
    const result = await db.$transaction(async (tx) => {
      const now = new Date();
      for (const record of body.records) {
        await tx.attendanceRecord.upsert({
          where: {
            sessionId_studentId: {
              sessionId: session.id, studentId: record.studentId,
            },
          },
          update: {
            status: record.status, recordedById: req.user!.id,
            recordedAt: now,
          },
          create: {
            sessionId: session.id, studentId: record.studentId,
            status: record.status, recordedById: req.user!.id,
            recordedAt: now,
          },
        });
      }
      if (body.closeSession) {
        await tx.attendanceSession.update({
          where: { id: session.id }, data: { status: "CLOSED" },
        });
      }
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.attendance.records.write",
        targetType: "attendance_session", targetId: session.id,
        metadata: { cohortId: session.cohortId, records: body.records.length },
        ...auditMeta(req),
      });
      const all = await tx.attendanceRecord.findMany({
        where: { sessionId: session.id }, select: { status: true },
      });
      return summarizeAttendance(all.map((r) => r.status as AttendanceStatus));
    });
    res.json({
      item: {
        sessionId: session.id,
        recorded: body.records.length,
        summary: result,
      },
    });
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/attendance",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    const scope = cohortScope(cohort);
    if (can(ctx, "institution.attendance.read", scope)) {
      const data = await attendanceFor(cohort.id);
      res.json({ cohortId: cohort.id, view: "staff", ...data });
      return;
    }
    requirePerm(ctx, "institution.attendance.read.own", {
      ...scope, studentId: req.user!.id,
    });
    const data = await attendanceFor(cohort.id, req.user!.id);
    res.json({ cohortId: cohort.id, view: "student", ...data });
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/students/:studentId/attendance",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    const studentId = idParam(req, "studentId");
    const scope = { ...cohortScope(cohort), studentId };
    if (!can(ctx, "institution.attendance.read", scope)) {
      requirePerm(ctx, "institution.attendance.read.own", scope);
    }
    const data = await attendanceFor(cohort.id, studentId);
    if (data.students.length === 0) {
      throw new NotFoundError("STUDENT_NOT_FOUND", "Student not found in this cohort.");
    }
    res.json({
      item: {
        cohortId: cohort.id,
        sessions: data.sessions,
        ...data.students[0],
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Calendar + events + ICS
// ---------------------------------------------------------------------------

const eventBody = z.object({
  type: z
    .enum(["CLASS", "EXAM", "DEADLINE", "HOLIDAY", "WORKSHOP", "OTHER"])
    .optional()
    .default("CLASS"),
  title: z.string().min(1).max(300),
  description: z.string().max(5000).optional().default(""),
  startsAt: dateSchema,
  endsAt: dateSchema,
  location: z.string().max(300).optional().default(""),
  status: z.enum(["SCHEDULED", "CANCELLED"]).optional().default("SCHEDULED"),
});
const eventPatch = eventBody.partial();

async function cohortCalendarEvents(cohortId: string, organizationId: string) {
  const [events, assignments, sessions] = await Promise.all([
    db.academicEvent.findMany({
      where: {
        organizationId,
        OR: [{ cohortId }, { cohortId: null }],
      },
      orderBy: { startsAt: "asc" }, take: 500,
    }),
    db.academicAssignment.findMany({
      where: {
        cohortId, status: { in: ["PUBLISHED", "CLOSED"] },
        dueAt: { not: null },
      },
      orderBy: { dueAt: "asc" }, take: 200,
    }),
    db.attendanceSession.findMany({
      where: { cohortId, status: { not: "CANCELLED" } },
      orderBy: { startsAt: "asc" }, take: 200,
    }),
  ]);
  const items = [
    ...events.map((e) => ({ ...eventDto(e), source: "event" as const })),
    ...assignments.map((a) => ({
      id: `assignment:${a.id}`, organizationId, cohortId,
      type: "DEADLINE", title: `Due: ${a.title}`, description: "",
      startsAt: iso(a.dueAt), endsAt: iso(a.closesAt ?? a.dueAt),
      location: "", status: "SCHEDULED", createdAt: iso(a.createdAt),
      source: "assignment" as const,
    })),
    ...sessions.map((s) => ({
      id: `session:${s.id}`, organizationId, cohortId,
      type: "CLASS", title: s.title, description: "",
      startsAt: iso(s.startsAt), endsAt: iso(s.endsAt),
      location: "", status: "SCHEDULED", createdAt: iso(s.createdAt),
      source: "attendance_session" as const,
    })),
  ].sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));
  return { events, items };
}

router.get(
  "/api/v1/cohorts/:cohortId/calendar",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.calendar.read", cohortScope(cohort));
    const { items } = await cohortCalendarEvents(cohort.id, ctx.organizationId);
    res.json({ cohortId: cohort.id, items });
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/calendar.ics",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.calendar.read", cohortScope(cohort));
    const { items } = await cohortCalendarEvents(cohort.id, ctx.organizationId);
    const ics = buildIcs({
      calendarName: `${cohort.name} (${cohort.code})`,
      events: items.map((e) => ({
        id: e.id, title: e.title, description: e.description,
        location: e.location,
        startsAt: new Date(e.startsAt as string),
        endsAt: new Date(e.endsAt as string),
        status: e.status,
      })),
    });
    res
      .type("text/calendar")
      .setHeader(
        "Content-Disposition",
        `attachment; filename="cohort-${cohort.code}.ics"`,
      )
      .send(ics);
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/events",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.calendar.read", cohortScope(cohort));
    const rows = await db.academicEvent.findMany({
      where: { cohortId: cohort.id },
      orderBy: { startsAt: "asc" }, take: 200,
    });
    res.json({ items: rows.map(eventDto) });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/events",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.calendar.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(eventBody, req.body);
    if (new Date(body.endsAt) <= new Date(body.startsAt)) {
      throw new ValidationError("INVALID_EVENT_RANGE", "Event endsAt must be after startsAt.");
    }
    const row = await db.$transaction(async (tx) => {
      const created = await tx.academicEvent.create({
        data: {
          organizationId: ctx.organizationId, cohortId: cohort.id,
          type: body.type, title: cleanText(body.title, 300),
          description: cleanText(body.description),
          startsAt: new Date(body.startsAt), endsAt: new Date(body.endsAt),
          location: cleanText(body.location, 300), status: body.status,
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.event.create",
        targetType: "academic_event", targetId: created.id,
        metadata: { cohortId: cohort.id, type: body.type }, ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({ item: eventDto(row) });
  }),
);

router.patch(
  "/api/v1/cohorts/:cohortId/events/:eventId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.calendar.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(eventPatch, req.body);
    const existing = await db.academicEvent.findFirst({
      where: { id: idParam(req, "eventId"), cohortId: cohort.id },
    });
    if (!existing) throw new NotFoundError("EVENT_NOT_FOUND", "Event not found.");
    const startsAt = body.startsAt ? new Date(body.startsAt) : existing.startsAt;
    const endsAt = body.endsAt ? new Date(body.endsAt) : existing.endsAt;
    if (endsAt <= startsAt) {
      throw new ValidationError("INVALID_EVENT_RANGE", "Event endsAt must be after startsAt.");
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.academicEvent.update({
        where: { id: existing.id },
        data: {
          ...(body.type ? { type: body.type } : {}),
          ...(body.title !== undefined ? { title: cleanText(body.title, 300) } : {}),
          ...(body.description !== undefined
            ? { description: cleanText(body.description) }
            : {}),
          startsAt, endsAt,
          ...(body.location !== undefined
            ? { location: cleanText(body.location, 300) }
            : {}),
          ...(body.status ? { status: body.status } : {}),
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.event.update",
        targetType: "academic_event", targetId: existing.id, ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: eventDto(row) });
  }),
);

router.delete(
  "/api/v1/cohorts/:cohortId/events/:eventId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.calendar.manage", cohortScope(cohort));
    requireWritable(ctx);
    const existing = await db.academicEvent.findFirst({
      where: { id: idParam(req, "eventId"), cohortId: cohort.id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("EVENT_NOT_FOUND", "Event not found.");
    await db.$transaction(async (tx) => {
      await tx.academicEvent.update({
        where: { id: existing.id }, data: { status: "CANCELLED" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.event.cancel",
        targetType: "academic_event", targetId: existing.id, ...auditMeta(req),
      });
    });
    res.json({ item: { id: existing.id, status: "CANCELLED" } });
  }),
);

// Institution-wide events (cohortId null) under the institution surface.
router.get(
  "/api/v1/institutions/:orgId/events",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.calendar.read");
    const rows = await db.academicEvent.findMany({
      where: { organizationId: ctx.organizationId, cohortId: null },
      orderBy: { startsAt: "asc" }, take: 200,
    });
    res.json({ items: rows.map(eventDto) });
  }),
);

router.post(
  "/api/v1/institutions/:orgId/events",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.calendar.manage");
    requireWritable(ctx);
    const body = parse(eventBody, req.body);
    if (new Date(body.endsAt) <= new Date(body.startsAt)) {
      throw new ValidationError("INVALID_EVENT_RANGE", "Event endsAt must be after startsAt.");
    }
    const row = await db.$transaction(async (tx) => {
      const created = await tx.academicEvent.create({
        data: {
          organizationId: ctx.organizationId, cohortId: null,
          type: body.type, title: cleanText(body.title, 300),
          description: cleanText(body.description),
          startsAt: new Date(body.startsAt), endsAt: new Date(body.endsAt),
          location: cleanText(body.location, 300), status: body.status,
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.event.create",
        targetType: "academic_event", targetId: created.id,
        metadata: { type: body.type }, ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({ item: eventDto(row) });
  }),
);

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/cohorts/:cohortId/announcements",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.announcements.read", cohortScope(cohort));
    const isStaff = can(ctx, "institution.announcements.manage", cohortScope(cohort));
    const rows = await db.cohortAnnouncement.findMany({
      where: {
        cohortId: cohort.id,
        ...(isStaff ? {} : { status: "PUBLISHED" }),
      },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      take: 100,
    });
    res.json({ items: rows.map(announcementDto) });
  }),
);

const announcementBody = z.object({
  title: z.string().min(1).max(300),
  content: z.string().max(20_000).optional().default(""),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("DRAFT"),
  pinned: z.boolean().optional().default(false),
});

router.post(
  "/api/v1/cohorts/:cohortId/announcements",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.announcements.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(announcementBody, req.body);
    const row = await db.$transaction(async (tx) => {
      const created = await tx.cohortAnnouncement.create({
        data: {
          cohortId: cohort.id, authorId: req.user!.id,
          title: cleanText(body.title, 300),
          content: cleanText(body.content, 20_000),
          status: body.status, pinned: body.pinned,
          publishedAt: body.status === "PUBLISHED" ? new Date() : null,
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.announcement.create",
        targetType: "cohort_announcement", targetId: created.id,
        metadata: { cohortId: cohort.id, status: body.status },
        ...auditMeta(req),
      });
      if (body.status === "PUBLISHED") {
        const members = await tx.cohortMembership.findMany({
          where: { cohortId: cohort.id, status: "ACTIVE" },
          select: { userId: true }, take: 500,
        });
        for (const m of members) {
          if (m.userId === req.user!.id) continue;
          await notifyInstitution(tx, {
            userId: m.userId, type: "institution_announcement",
            text: `Announcement in ${cohort.name}: ${created.title}`,
            href: `/institutions/${ctx.organizationId}/cohorts/${cohort.id}`,
            dedupeKey: `announcement:${created.id}:${m.userId}`,
          });
        }
      }
      return created;
    });
    res.status(201).json({ item: announcementDto(row) });
  }),
);

router.patch(
  "/api/v1/cohorts/:cohortId/announcements/:announcementId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.announcements.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        title: z.string().min(1).max(300).optional(),
        content: z.string().max(20_000).optional(),
        status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
        pinned: z.boolean().optional(),
      }),
      req.body,
    );
    const existing = await db.cohortAnnouncement.findFirst({
      where: { id: idParam(req, "announcementId"), cohortId: cohort.id },
    });
    if (!existing) {
      throw new NotFoundError("ANNOUNCEMENT_NOT_FOUND", "Announcement not found.");
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.cohortAnnouncement.update({
        where: { id: existing.id },
        data: {
          ...(body.title !== undefined ? { title: cleanText(body.title, 300) } : {}),
          ...(body.content !== undefined
            ? { content: cleanText(body.content, 20_000) }
            : {}),
          ...(body.status ? { status: body.status } : {}),
          ...(body.pinned !== undefined ? { pinned: body.pinned } : {}),
          ...(body.status === "PUBLISHED" && existing.status !== "PUBLISHED"
            ? { publishedAt: new Date() }
            : {}),
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.announcement.update",
        targetType: "cohort_announcement", targetId: existing.id,
        metadata: { cohortId: cohort.id, pinned: updated.pinned, status: updated.status },
        ...auditMeta(req),
      });
      return updated;
    });
    res.json({ item: announcementDto(row) });
  }),
);

router.delete(
  "/api/v1/cohorts/:cohortId/announcements/:announcementId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.announcements.manage", cohortScope(cohort));
    requireWritable(ctx);
    const existing = await db.cohortAnnouncement.findFirst({
      where: { id: idParam(req, "announcementId"), cohortId: cohort.id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError("ANNOUNCEMENT_NOT_FOUND", "Announcement not found.");
    }
    await db.$transaction(async (tx) => {
      await tx.cohortAnnouncement.update({
        where: { id: existing.id },
        data: { status: "ARCHIVED", pinned: false },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.announcement.archive",
        targetType: "cohort_announcement", targetId: existing.id,
        ...auditMeta(req),
      });
    });
    res.json({ item: { id: existing.id, status: "ARCHIVED" } });
  }),
);

// ---------------------------------------------------------------------------
// Cohort discussions (DiscussionThread reuse, cohort-private)
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/cohorts/:cohortId/discussions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.discussions.read", cohortScope(cohort));
    const rows = await db.discussionThread.findMany({
      where: {
        cohortId: cohort.id,
        status: { in: ["published", "archived"] },
        restricted: false,
      },
      include: {
        author: { select: { id: true, name: true } },
      },
      orderBy: [{ pinned: "desc" }, { lastActivityAt: "desc" }],
      take: 100,
    });
    res.json({
      items: rows.map((t) => ({
        id: t.id, slug: t.slug, type: t.type, title: t.title,
        summary: t.summary, body: t.body, author: t.author,
        score: t.score, answerCount: t.answerCount,
        commentCount: t.commentCount, pinned: t.pinned,
        locked: t.locked, status: t.status,
        createdAt: iso(t.createdAt), lastActivityAt: iso(t.lastActivityAt),
        cohortId: t.cohortId,
      })),
    });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/discussions",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.discussions.post", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        title: z.string().min(3).max(300),
        body: z.string().min(1).max(50_000),
        type: z
          .enum(["question", "discussion", "article", "showcase", "code-feedback", "resource"])
          .optional()
          .default("discussion"),
      }),
      req.body,
    );
    const { uniqueThreadSlug, buildSearchText } = await import(
      "../community/service.js"
    );
    const { slugifyTitle, summarize } = await import("../community/core.js");
    void slugifyTitle;
    const thread = await db.$transaction(async (tx) => {
      // Internal category: status archived (B12 domain) keeps it out of the public
      // category list and unresolvable for public thread creation.
      const category = await tx.discussionCategory.upsert({
        where: { slug: "cohort-discussions" },
        update: {},
        create: {
          slug: "cohort-discussions",
          name: "Cohort Discussions",
          description: "Private cohort discussions (B14).",
          icon: "users",
          position: 999,
          status: "archived",
        },
      });
      const slug = await uniqueThreadSlug(tx, body.title);
      const now = new Date();
      const created = await tx.discussionThread.create({
        data: {
          slug, type: body.type, status: "published",
          title: cleanText(body.title, 300),
          body: cleanText(body.body, 50_000),
          summary: summarize(body.body),
          categoryId: category.id,
          authorId: req.user!.id,
          cohortId: cohort.id,
          searchText: buildSearchText({
            type: body.type, categoryName: category.name,
            categorySlug: category.slug, tags: [],
          }),
          publishedAt: now, lastActivityAt: now,
        },
      });
      await tx.discussionRevision.create({
        data: {
          threadId: created.id, versionNumber: 1,
          title: created.title, body: created.body,
          editedById: req.user!.id,
          editReason: "Cohort discussion created",
        },
      });
      await tx.discussionSubscription.create({
        data: { threadId: created.id, userId: req.user!.id, level: "all" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.cohort.discussion.create",
        targetType: "discussion_thread", targetId: created.id,
        metadata: { cohortId: cohort.id }, ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({
      item: {
        id: thread.id, slug: thread.slug, type: thread.type,
        title: thread.title, summary: thread.summary, body: thread.body,
        cohortId: thread.cohortId, status: thread.status,
        createdAt: iso(thread.createdAt),
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Resources (InstitutionResource shelf over catalogue Resource)
// ---------------------------------------------------------------------------

async function listInstitutionResources(
  organizationId: string,
  cohortId: string | null,
) {
  const rows = await db.institutionResource.findMany({
    where: {
      organizationId,
      ...(cohortId ? { cohortId } : { cohortId: null }),
    },
    include: { resource: true },
    orderBy: { createdAt: "asc" }, take: 200,
  });
  return rows.map((r) => ({
    id: r.id, organizationId: r.organizationId, cohortId: r.cohortId,
    scope: r.scope, addedById: r.addedById, createdAt: iso(r.createdAt),
    resource: {
      id: r.resource.id, source: r.resource.source,
      title: r.resource.title, type: r.resource.type,
      description: r.resource.description, level: r.resource.level,
      access: r.resource.access, tags: r.resource.tags,
      url: r.resource.url, status: r.resource.status,
    },
  }));
}

const resourceLinkBody = z.object({
  resourceId: z.string().min(1).max(200),
});

router.get(
  "/api/v1/institutions/:orgId/resources",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.resources.read");
    res.json({ items: await listInstitutionResources(ctx.organizationId, null) });
  }),
);

router.post(
  "/api/v1/institutions/:orgId/resources",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.resources.manage");
    requireWritable(ctx);
    const body = parse(resourceLinkBody, req.body);
    const resource = await db.resource.findUnique({
      where: { id: body.resourceId }, select: { id: true },
    });
    if (!resource) {
      throw new ValidationError("RESOURCE_NOT_FOUND", "Catalogue resource not found.");
    }
    try {
      const row = await db.$transaction(async (tx) => {
        const created = await tx.institutionResource.create({
          data: {
            organizationId: ctx.organizationId, cohortId: null,
            cohortKey: "", resourceId: body.resourceId,
            scope: "INSTITUTION", addedById: req.user!.id,
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole, action: "institution.resource.add",
          targetType: "institution_resource", targetId: created.id,
          metadata: { resourceId: body.resourceId }, ...auditMeta(req),
        });
        return created;
      });
      res.status(201).json({
        item: { id: row.id, resourceId: row.resourceId, scope: row.scope },
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("RESOURCE_ALREADY_LINKED", "That resource is already on the institution shelf.");
      }
      throw err;
    }
  }),
);

router.delete(
  "/api/v1/institutions/:orgId/resources/:linkId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.resources.manage");
    requireWritable(ctx);
    const existing = await db.institutionResource.findFirst({
      where: {
        id: idParam(req, "linkId"), organizationId: ctx.organizationId,
        cohortId: null,
      },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("RESOURCE_LINK_NOT_FOUND", "Resource link not found.");
    await db.$transaction(async (tx) => {
      await tx.institutionResource.delete({ where: { id: existing.id } });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.resource.remove",
        targetType: "institution_resource", targetId: existing.id,
        ...auditMeta(req),
      });
    });
    res.status(204).send();
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/resources",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.resources.read", cohortScope(cohort));
    const [cohortItems, institutionItems] = await Promise.all([
      listInstitutionResources(ctx.organizationId, cohort.id),
      listInstitutionResources(ctx.organizationId, null),
    ]);
    res.json({ items: [...cohortItems, ...institutionItems] });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/resources",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.resources.manage", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(resourceLinkBody, req.body);
    const resource = await db.resource.findUnique({
      where: { id: body.resourceId }, select: { id: true },
    });
    if (!resource) {
      throw new ValidationError("RESOURCE_NOT_FOUND", "Catalogue resource not found.");
    }
    try {
      const row = await db.$transaction(async (tx) => {
        const created = await tx.institutionResource.create({
          data: {
            organizationId: ctx.organizationId, cohortId: cohort.id,
            cohortKey: cohort.id, resourceId: body.resourceId,
            scope: "COHORT", addedById: req.user!.id,
          },
        });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole, action: "institution.resource.add",
          targetType: "institution_resource", targetId: created.id,
          metadata: { resourceId: body.resourceId, cohortId: cohort.id },
          ...auditMeta(req),
        });
        return created;
      });
      res.status(201).json({
        item: {
          id: row.id, resourceId: row.resourceId, scope: row.scope,
          cohortId: cohort.id,
        },
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("RESOURCE_ALREADY_LINKED", "That resource is already on the cohort shelf.");
      }
      throw err;
    }
  }),
);

router.delete(
  "/api/v1/cohorts/:cohortId/resources/:linkId",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.resources.manage", cohortScope(cohort));
    requireWritable(ctx);
    const existing = await db.institutionResource.findFirst({
      where: { id: idParam(req, "linkId"), cohortId: cohort.id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("RESOURCE_LINK_NOT_FOUND", "Resource link not found.");
    await db.$transaction(async (tx) => {
      await tx.institutionResource.delete({ where: { id: existing.id } });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.resource.remove",
        targetType: "institution_resource", targetId: existing.id,
        metadata: { cohortId: cohort.id }, ...auditMeta(req),
      });
    });
    res.status(204).send();
  }),
);

// ---------------------------------------------------------------------------
// Research (B13 wired) + cohort conversation (B07 reuse)
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/institutions/:orgId/research",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    // Institution-scope readers, research readers, and cohort-only
    // members (students) may open the research surface; collection
    // visibility below is scope-filtered per row.
    if (
      !can(ctx, "institution.read") &&
      !can(ctx, "institution.research.read") &&
      ctx.cohortRoles.size === 0
    ) {
      requirePerm(ctx, "institution.read");
    }
    // B13 collections scoped to this institution. Visibility follows
    // scope: institution collections for members with research/read
    // access, department collections for that department's scope,
    // cohort collections for cohort members (or research staff).
    // Metadata only — private libraries/notes never surface here.
    const collections = await db.researchCollection.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        items: {
          orderBy: { position: "asc" },
          include: {
            paper: {
              select: {
                id: true, title: true, year: true, venue: true,
                type: true, oaStatus: true, status: true,
              },
            },
          },
        },
        owner: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });
    const visible = collections.filter((c) => {
      if (c.ownerId === ctx.userId || c.visibility === "PUBLIC") return true;
      if (c.scope === "INSTITUTION") {
        return can(ctx, "institution.research.read") || can(ctx, "institution.read");
      }
      if (c.scope === "DEPARTMENT" && c.departmentId) {
        return (
          can(ctx, "institution.research.read", { departmentId: c.departmentId }) ||
          can(ctx, "institution.read", { departmentId: c.departmentId })
        );
      }
      if (c.scope === "COHORT" && c.cohortId) {
        return (
          ctx.cohortRoles.has(c.cohortId) ||
          can(ctx, "institution.research.read", { cohortId: c.cohortId })
        );
      }
      return false;
    });
    res.json({
      item: {
        available: true,
        hasResearchCapability: ctx.capabilities.includes("RESEARCH_ORGANIZATION"),
        canCoordinateResearch: can(ctx, "institution.research.read"),
        canManageResearch: can(ctx, "institution.research.manage"),
        collections: visible.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          visibility: c.visibility,
          scope: c.scope,
          departmentId: c.departmentId,
          cohortId: c.cohortId,
          owner: c.owner,
          isDemo: c.isDemo,
          itemCount: c.items.filter((i) => i.paper.status === "published").length,
          items: c.items
            .filter((i) => i.paper.status === "published")
            .map((i) => ({
              position: i.position,
              paper: {
                id: i.paper.id, title: i.paper.title, year: i.paper.year,
                venue: i.paper.venue, type: i.paper.type,
                oaStatus: i.paper.oaStatus,
              },
            })),
          createdAt: c.createdAt.toISOString(),
          updatedAt: c.updatedAt.toISOString(),
        })),
        endpoints: {
          collections: "/api/v1/research/collections",
          papers: "/api/v1/research/papers",
          discover: "/api/v1/research/discover",
        },
      },
    });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/conversation",
  requireAuth, writeLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.messaging.manage", cohortScope(cohort));
    requireWritable(ctx);
    const existing = await db.conversation.findUnique({
      where: { cohortId: cohort.id },
      include: { participants: { where: { status: "ACTIVE" } } },
    });
    if (existing) {
      res.json({
        item: {
          id: existing.id, type: existing.type, title: existing.title,
          cohortId: cohort.id,
          participantCount: existing.participants.length,
          created: false,
        },
      });
      return;
    }
    const members = await db.cohortMembership.findMany({
      where: { cohortId: cohort.id, status: "ACTIVE" },
      select: { userId: true, role: true }, take: 500,
    });
    const conversation = await db.$transaction(async (tx) => {
      const created = await tx.conversation.create({
        data: {
          type: "GROUP",
          title: `${cohort.name} (${cohort.code})`,
          description: `Cohort conversation for ${cohort.name}.`,
          createdById: req.user!.id,
          organizationId: ctx.organizationId,
          cohortId: cohort.id,
        },
      });
      const participantIds = new Set(members.map((m) => m.userId));
      participantIds.add(req.user!.id);
      await tx.conversationParticipant.createMany({
        data: [...participantIds].map((userId) => ({
          conversationId: created.id,
          userId,
          role: userId === req.user!.id ? "OWNER" : "MEMBER",
          status: "ACTIVE",
        })),
        skipDuplicates: true,
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.cohort.conversation.create",
        targetType: "conversation", targetId: created.id,
        metadata: { cohortId: cohort.id, participants: participantIds.size },
        ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({
      item: {
        id: conversation.id, type: conversation.type,
        title: conversation.title, cohortId: cohort.id,
        participantCount: members.length, created: true,
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Completion
// ---------------------------------------------------------------------------

router.get(
  "/api/v1/cohorts/:cohortId/completion/eligibility",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.progress.read", cohortScope(cohort));
    const students = await db.cohortMembership.findMany({
      where: { cohortId: cohort.id, role: "STUDENT", status: "ACTIVE" },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { joinedAt: "asc" }, take: 500,
    });
    const existing = await db.academicCompletionRecord.findMany({
      where: { cohortId: cohort.id },
      select: { studentId: true, status: true, id: true },
    });
    const byStudent = new Map(existing.map((r) => [r.studentId, r]));
    const items = [];
    for (const student of students) {
      const eligibility = await completionEligibility(
        cohort.id, student.userId, ctx.settings,
      );
      items.push({
        student: { id: student.user.id, name: student.user.name },
        eligible: eligibility.eligible,
        checks: eligibility.checks,
        completionRecord: byStudent.get(student.userId) ?? null,
      });
    }
    res.json({
      cohortId: cohort.id,
      thresholds: ctx.settings.completionThresholds,
      attendanceRequired: ctx.settings.attendanceRequired,
      items,
    });
  }),
);

router.post(
  "/api/v1/cohorts/:cohortId/completion/issue",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.completion.issue", cohortScope(cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({
        studentIds: z.array(z.string().min(1).max(200)).min(1).max(500),
        force: z.boolean().optional().default(false),
        reason: z.string().max(2000).optional(),
      }),
      req.body,
    );
    if (body.force && !body.reason?.trim()) {
      throw new ValidationError(
        "FORCE_REASON_REQUIRED",
        "Issuing completion below thresholds (force) requires a reason.",
      );
    }
    const results = [];
    for (const studentId of [...new Set(body.studentIds)]) {
      const membership = await db.cohortMembership.findFirst({
        where: { cohortId: cohort.id, userId: studentId, role: "STUDENT" },
        select: { id: true },
      });
      if (!membership) {
        results.push({ studentId, status: "NOT_COHORT_STUDENT" });
        continue;
      }
      const existing = await db.academicCompletionRecord.findUnique({
        where: { cohortId_studentId: { cohortId: cohort.id, studentId } },
      });
      if (existing?.status === "ISSUED") {
        results.push({
          studentId, status: "ALREADY_ISSUED", recordId: existing.id,
          idempotent: true,
        });
        continue;
      }
      const eligibility = await completionEligibility(
        cohort.id, studentId, ctx.settings,
      );
      if (!eligibility.eligible && !body.force) {
        results.push({
          studentId, status: "NOT_ELIGIBLE", checks: eligibility.checks,
        });
        continue;
      }
      const record = await db.$transaction(async (tx) => {
        const requirements = {
          checks: eligibility.checks,
          thresholds: ctx.settings.completionThresholds,
          attendanceRequired: ctx.settings.attendanceRequired,
          forced: body.force && !eligibility.eligible,
          forceReason: body.force ? cleanText(body.reason ?? "", 2000) : null,
          evaluatedAt: new Date().toISOString(),
        };
        const row = existing
          ? await tx.academicCompletionRecord.update({
              where: { id: existing.id },
              data: {
                status: "ISSUED", requirements,
                issuedById: req.user!.id, issuedAt: new Date(),
                revokedAt: null, revokeReason: null,
              },
            })
          : await tx.academicCompletionRecord.create({
              data: {
                cohortId: cohort.id, studentId, status: "ISSUED",
                requirements, issuedById: req.user!.id,
              },
            });
        await auditInstitution(tx, {
          organizationId: ctx.organizationId, actorId: req.user!.id,
          actorRole: ctx.institutionRole,
          action: "institution.completion.issue",
          targetType: "academic_completion", targetId: row.id,
          metadata: {
            cohortId: cohort.id, studentId,
            forced: requirements.forced,
          },
          ...auditMeta(req),
        });
        await notifyInstitution(tx, {
          userId: studentId, type: "institution_completion_issued",
          text: `Your completion record for ${cohort.name} was issued.`,
          href: `/institutions/${ctx.organizationId}/cohorts/${cohort.id}`,
          dedupeKey: `completion:${row.id}:issued:${row.issuedAt.getTime()}`,
        });
        return row;
      });
      results.push({
        studentId, status: "ISSUED", recordId: record.id,
        eligible: eligibility.eligible,
      });
    }
    res.json({ cohortId: cohort.id, results });
  }),
);

router.post(
  "/api/v1/academic-completion/:id/revoke",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const record = await db.academicCompletionRecord.findUnique({
      where: { id: idParam(req, "id") },
      include: { cohort: true },
    });
    if (!record) {
      throw new NotFoundError("COMPLETION_NOT_FOUND", "Completion record not found.");
    }
    const ctx = await loadInstitutionContext(
      record.cohort.organizationId, req.user!.id,
    );
    requirePerm(ctx, "institution.completion.issue", cohortScope(record.cohort));
    requireWritable(ctx);
    const body = parse(
      z.object({ reason: z.string().min(3).max(2000) }),
      req.body,
    );
    if (record.status === "REVOKED") {
      res.json({ item: completionDto(record), idempotent: true });
      return;
    }
    const row = await db.$transaction(async (tx) => {
      const updated = await tx.academicCompletionRecord.update({
        where: { id: record.id },
        data: {
          status: "REVOKED", revokedAt: new Date(),
          revokeReason: cleanText(body.reason, 2000),
        },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole,
        action: "institution.completion.revoke",
        targetType: "academic_completion", targetId: record.id,
        metadata: { cohortId: record.cohortId, studentId: record.studentId },
        ...auditMeta(req),
      });
      await notifyInstitution(tx, {
        userId: record.studentId, type: "institution_completion_revoked",
        text: `Your completion record for ${record.cohort.name} was revoked. Contact your institution for details.`,
        href: `/institutions/${ctx.organizationId}/cohorts/${record.cohortId}`,
        dedupeKey: `completion:${record.id}:revoked:${updated.revokedAt?.getTime()}`,
      });
      return updated;
    });
    res.json({ item: completionDto(row) });
  }),
);

router.get(
  "/api/v1/users/me/completion-records",
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await db.academicCompletionRecord.findMany({
      where: { studentId: req.user!.id },
      include: {
        cohort: {
          select: {
            id: true, name: true, code: true, organizationId: true,
          },
        },
      },
      orderBy: { issuedAt: "desc" }, take: 100,
    });
    res.json({
      items: rows.map((r) => ({ ...completionDto(r), cohort: r.cohort })),
    });
  }),
);

// ---------------------------------------------------------------------------
// Overview / analytics (actual counts; definitions documented inline)
// ---------------------------------------------------------------------------

async function institutionOverview(ctx: InstitutionContext) {
  const orgId = ctx.organizationId;
  const [
    members, departments, programs, terms, cohorts,
    cohortStatus, students, staff, assignments, submissions,
    gradesReleased, attendanceSessions, completionIssued,
    pendingInvitations, announcements,
  ] = await Promise.all([
    db.organizationMember.count({
      where: { organizationId: orgId, status: "active" },
    }),
    db.department.count({ where: { organizationId: orgId, status: "ACTIVE" } }),
    db.academicProgram.count({ where: { organizationId: orgId, status: "ACTIVE" } }),
    db.academicTerm.count({ where: { organizationId: orgId } }),
    db.cohort.count({ where: { organizationId: orgId } }),
    db.cohort.groupBy({
      by: ["status"], where: { organizationId: orgId }, _count: { _all: true },
    }),
    db.cohortMembership.count({
      where: {
        role: "STUDENT", status: "ACTIVE",
        cohort: { organizationId: orgId },
      },
    }),
    db.cohortMembership.count({
      where: {
        role: { not: "STUDENT" }, status: "ACTIVE",
        cohort: { organizationId: orgId },
      },
    }),
    db.academicAssignment.count({
      where: { organizationId: orgId, status: { in: ["PUBLISHED", "CLOSED"] } },
    }),
    db.assignmentSubmission.count({
      where: { assignment: { organizationId: orgId } },
    }),
    db.academicGrade.count({
      where: {
        status: "RELEASED",
        assignment: { organizationId: orgId },
      },
    }),
    db.attendanceSession.count({
      where: { cohort: { organizationId: orgId } },
    }),
    db.academicCompletionRecord.count({
      where: { status: "ISSUED", cohort: { organizationId: orgId } },
    }),
    db.organizationInvitation.count({
      where: {
        organizationId: orgId, status: "pending",
        role: { in: [...INSTITUTION_ROLES] },
      },
    }),
    db.cohortAnnouncement.count({
      where: { status: "PUBLISHED", cohort: { organizationId: orgId } },
    }),
  ]);
  return {
    organizationId: orgId,
    definitions: {
      members: "Active OrganizationMember rows in this institution.",
      students: "Active STUDENT cohort memberships (a student in two cohorts counts twice).",
      staff: "Active non-student cohort memberships.",
      assignments: "Published or closed academic assignments.",
      gradesReleased: "AcademicGrade cells in RELEASED state.",
      completionIssued: "AcademicCompletionRecord rows in ISSUED state.",
    },
    counts: {
      members, departments, programs, terms, cohorts,
      cohortsByStatus: Object.fromEntries(
        cohortStatus.map((c) => [c.status, c._count._all]),
      ),
      students, staff, assignments, submissions, gradesReleased,
      attendanceSessions, completionIssued, pendingInvitations,
      announcements,
    },
  };
}

router.get(
  "/api/v1/institutions/:orgId/overview",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    const { org, profile } = await loadOrgProfile(ctx.organizationId);
    res.json({
      item: {
        institution: institutionDto(org, profile, ctx),
        ...(await institutionOverview(ctx)),
      },
    });
  }),
);

router.get(
  "/api/v1/institutions/:orgId/analytics",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.analytics.read");
    const overview = await institutionOverview(ctx);
    const cohorts = await db.cohort.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "asc" }, take: 100,
    });
    const cohortRows = [];
    for (const cohort of cohorts) {
      if (!can(ctx, "institution.analytics.read", cohortScope(cohort))) continue;
      const [counts, book, attendance] = await Promise.all([
        cohortCounts(cohort.id),
        gradebookFor(cohort.id, ctx.settings),
        attendanceFor(cohort.id),
      ]);
      const gradePercents = book.students
        .map((s) => s.totalPercent)
        .filter((p): p is number => p !== null);
      const attendancePercents = attendance.students
        .map((s) => s.summary.percent)
        .filter((p): p is number => p !== null);
      const avg = (xs: number[]) =>
        xs.length
          ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100
          : null;
      cohortRows.push({
        cohort: cohortDto(cohort, counts),
        averageGradePercent: avg(gradePercents),
        gradedStudents: gradePercents.length,
        averageAttendancePercent: avg(attendancePercents),
        attendanceStudents: attendancePercents.length,
        smallGroup: counts.students < ctx.settings.smallGroupThreshold,
      });
    }
    res.json({
      item: {
        ...overview,
        cohorts: cohortRows,
        smallGroupThreshold: ctx.settings.smallGroupThreshold,
        caution:
          "Averages over small groups are flagged smallGroup and must not be used to identify individual students.",
      },
    });
  }),
);

router.get(
  "/api/v1/cohorts/:cohortId/analytics",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { cohort, ctx } = await loadCohortContext(
      idParam(req, "cohortId"), req.user!.id,
    );
    requirePerm(ctx, "institution.analytics.read", cohortScope(cohort));
    const [counts, book, attendance, curriculum] = await Promise.all([
      cohortCounts(cohort.id),
      gradebookFor(cohort.id, ctx.settings),
      attendanceFor(cohort.id),
      db.cohortCurriculum.findMany({
        where: { cohortId: cohort.id }, orderBy: { position: "asc" },
      }),
    ]);
    const students = await db.cohortMembership.findMany({
      where: { cohortId: cohort.id, role: "STUDENT", status: "ACTIVE" },
      select: { userId: true }, take: 500,
    });
    const progressPercents: number[] = [];
    for (const s of students) {
      const p = await curriculumProgressFor(s.userId, curriculum);
      if (p.requiredPercent !== null) progressPercents.push(p.requiredPercent);
    }
    const avg = (xs: number[]) =>
      xs.length
        ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100
        : null;
    const gradePercents = book.students
      .map((s) => s.totalPercent)
      .filter((p): p is number => p !== null);
    const attendancePercents = attendance.students
      .map((s) => s.summary.percent)
      .filter((p): p is number => p !== null);
    const [assignmentCounts, submissionCount, completionCount] =
      await Promise.all([
        db.academicAssignment.groupBy({
          by: ["status"], where: { cohortId: cohort.id },
          _count: { _all: true },
        }),
        db.assignmentSubmission.count({
          where: { assignment: { cohortId: cohort.id } },
        }),
        db.academicCompletionRecord.count({
          where: { cohortId: cohort.id, status: "ISSUED" },
        }),
      ]);
    res.json({
      item: {
        cohort: cohortDto(cohort, counts),
        definitions: {
          averageGradePercent:
            "Mean of student gradebook totals (weighted categories; ungraded never zero unless missingGradePolicy=zero).",
          averageAttendancePercent:
            "Mean of student attendance percents ((present + 0.5*late) / counted).",
          averageCurriculumPercent:
            "Mean of required-curriculum completion percents from real progress rows.",
        },
        averageGradePercent: avg(gradePercents),
        gradedStudents: gradePercents.length,
        averageAttendancePercent: avg(attendancePercents),
        averageCurriculumPercent: avg(progressPercents),
        assignmentsByStatus: Object.fromEntries(
          assignmentCounts.map((a) => [a.status, a._count._all]),
        ),
        submissions: submissionCount,
        completionIssued: completionCount,
        smallGroup: counts.students < ctx.settings.smallGroupThreshold,
        smallGroupThreshold: ctx.settings.smallGroupThreshold,
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Reports / export
// ---------------------------------------------------------------------------

const REPORT_KINDS = [
  "roster", "progress", "gradebook", "attendance", "completion", "overview",
] as const;

router.get(
  "/api/v1/institutions/:orgId/reports/:kind",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.reports.export");
    const kind = idParam(req, "kind");
    if (!(REPORT_KINDS as readonly string[]).includes(kind)) {
      throw new ValidationError(
        "UNKNOWN_REPORT",
        `Report kind must be one of: ${REPORT_KINDS.join(", ")}.`,
      );
    }
    const format = req.query.format === "csv" ? "csv" : "json";
    const cohortId =
      typeof req.query.cohortId === "string" ? req.query.cohortId : undefined;
    let cohort = null;
    if (cohortId) {
      cohort = await loadCohortInOrg(ctx, cohortId);
      requirePerm(ctx, "institution.reports.export", cohortScope(cohort));
    }
    const needsCohort = ["progress", "gradebook", "attendance"].includes(kind);
    if (needsCohort && !cohort) {
      throw new ValidationError(
        "COHORT_REQUIRED",
        `The ${kind} report needs a cohortId query parameter.`,
      );
    }
    let headers: string[] = [];
    let rows: unknown[][] = [];
    let jsonData: unknown = null;
    if (kind === "overview") {
      jsonData = await institutionOverview(ctx);
      headers = ["metric", "value"];
      rows = Object.entries(
        (jsonData as { counts: Record<string, unknown> }).counts,
      ).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : v]);
    } else if (kind === "roster") {
      const memberships = await db.cohortMembership.findMany({
        where: {
          cohort: { organizationId: ctx.organizationId },
          ...(cohort ? { cohortId: cohort.id } : {}),
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          cohort: { select: { code: true, name: true } },
        },
        orderBy: [{ cohortId: "asc" }, { role: "asc" }],
        take: 2000,
      });
      headers = ["cohort_code", "cohort_name", "user_id", "name", "email", "role", "status", "joined_at"];
      rows = memberships.map((m) => [
        m.cohort.code, m.cohort.name, m.userId, m.user.name,
        m.user.email, m.role, m.status, iso(m.joinedAt),
      ]);
      jsonData = { rows: memberships.length, items: rows };
    } else if (kind === "completion") {
      const records = await db.academicCompletionRecord.findMany({
        where: {
          cohort: { organizationId: ctx.organizationId },
          ...(cohort ? { cohortId: cohort.id } : {}),
        },
        include: {
          student: { select: { id: true, name: true } },
          cohort: { select: { code: true } },
        },
        orderBy: { issuedAt: "desc" }, take: 2000,
      });
      headers = ["cohort_code", "student_id", "student_name", "status", "issued_at", "revoked_at"];
      rows = records.map((r) => [
        r.cohort.code, r.studentId, r.student.name, r.status,
        iso(r.issuedAt), iso(r.revokedAt),
      ]);
      jsonData = { items: records.map((r) => completionDto(r)) };
    } else if (kind === "gradebook" && cohort) {
      const book = await gradebookFor(cohort.id, ctx.settings);
      headers = [
        "student_id", "student_name",
        ...book.assignments.map((a) => `${a.title} (${a.maxPoints})`),
        "total_percent",
      ];
      rows = book.students.map((s) => [
        s.student.id, s.student.name,
        ...s.cells.map((c) => c.pointsAwarded ?? c.status),
        s.totalPercent ?? "",
      ]);
      jsonData = book;
    } else if (kind === "attendance" && cohort) {
      const data = await attendanceFor(cohort.id);
      headers = [
        "student_id", "student_name", "present", "absent", "late",
        "excused", "not_recorded", "percent",
      ];
      rows = data.students.map((s) => [
        s.student.id, s.student.name, s.summary.present, s.summary.absent,
        s.summary.late, s.summary.excused, s.summary.notRecorded,
        s.summary.percent ?? "",
      ]);
      jsonData = data;
    } else if (kind === "progress" && cohort) {
      const curriculum = await db.cohortCurriculum.findMany({
        where: { cohortId: cohort.id }, orderBy: { position: "asc" },
      });
      const students = await db.cohortMembership.findMany({
        where: { cohortId: cohort.id, role: "STUDENT", status: "ACTIVE" },
        include: { user: { select: { id: true, name: true } } },
        take: 500,
      });
      headers = ["student_id", "student_name", "required_curriculum_percent"];
      const items = [];
      for (const student of students) {
        const progress = await curriculumProgressFor(student.userId, curriculum);
        rows.push([
          student.userId, student.user.name,
          progress.requiredPercent ?? "",
        ]);
        items.push({
          student: { id: student.user.id, name: student.user.name },
          requiredPercent: progress.requiredPercent,
          items: progress.items,
        });
      }
      jsonData = { cohortId: cohort.id, students: items };
    }
    await db.$transaction(async (tx) => {
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.report.export",
        targetType: "institution", targetId: ctx.organizationId,
        metadata: { kind, format, cohortId: cohort?.id ?? null, rows: rows.length },
        ...auditMeta(req),
      });
    });
    if (format === "csv") {
      res
        .type("text/csv")
        .setHeader(
          "Content-Disposition",
          `attachment; filename="${kind}-report.csv"`,
        )
        .send(toCsv(headers, rows));
      return;
    }
    res.json({ item: { kind, format, data: jsonData } });
  }),
);

// ---------------------------------------------------------------------------
// Settings / audit / roles
// ---------------------------------------------------------------------------

const settingsBody = z
  .object({
    gradeReleasePolicy: z.enum(["manual", "auto"]).optional(),
    missingGradePolicy: z.enum(["exclude", "zero"]).optional(),
    lateSubmissionDefault: z.enum(LATE_POLICIES).optional(),
    attendanceRequired: z.boolean().optional(),
    completionThresholds: z
      .object({
        curriculumPercent: z.number().min(0).max(100).optional(),
        gradePercent: z.number().min(0).max(100).optional(),
        attendancePercent: z.number().min(0).max(100).optional(),
      })
      .strict()
      .optional(),
    smallGroupThreshold: z.number().int().min(1).max(100).optional(),
  })
  .strict();

router.get(
  "/api/v1/institutions/:orgId/settings",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    res.json({ item: { settings: ctx.settings } });
  }),
);

router.patch(
  "/api/v1/institutions/:orgId/settings",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.settings.manage");
    requireWritable(ctx);
    const body = parse(settingsBody, req.body);
    const merged = settingsWithDefaults({
      ...ctx.settings,
      ...body,
      completionThresholds: {
        ...ctx.settings.completionThresholds,
        ...(body.completionThresholds ?? {}),
      },
    });
    await db.$transaction(async (tx) => {
      await tx.institutionProfile.update({
        where: { organizationId: ctx.organizationId },
        data: { settings: merged as never },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole: ctx.institutionRole, action: "institution.settings.update",
        targetType: "institution", targetId: ctx.organizationId,
        metadata: { fields: Object.keys(body) }, ...auditMeta(req),
      });
    });
    res.json({ item: { settings: merged } });
  }),
);

router.get(
  "/api/v1/institutions/:orgId/audit",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.audit.read");
    const { page, limit, skip } = pagination(req.query as Record<string, unknown>);
    const where = {
      metadata: {
        path: ["organizationId"],
        equals: ctx.organizationId,
      },
    } as never;
    const [total, rows] = await Promise.all([
      db.adminAuditLog.count({ where }),
      db.adminAuditLog.findMany({
        where, skip, take: limit, orderBy: { createdAt: "desc" },
        select: {
          id: true, actorId: true, actorRole: true, action: true,
          targetType: true, targetId: true, outcome: true,
          metadata: true, createdAt: true,
        },
      }),
    ]);
    res.json({
      items: rows.map((r) => ({ ...r, createdAt: iso(r.createdAt) })),
      meta: pageMeta(total, page, limit),
    });
  }),
);

router.get(
  "/api/v1/institutions/:orgId/roles",
  requireAuth,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.read");
    res.json({
      item: {
        roles: INSTITUTION_ROLES.map((role) => ({
          role,
          rank: ROLE_RANK[role],
          permissions: ROLE_PERMISSIONS[role],
        })),
        myRole: ctx.institutionRole,
        myGrants: ctx.grants,
        escalationRule:
          "Actors may grant only roles strictly below their own rank; INSTITUTION_OWNER may grant any role. The final active owner cannot be removed or demoted.",
        platformNote:
          "Institution roles grant no platform (B10) permission; platform roles grant no institution permission.",
      },
    });
  }),
);

const roleAssignmentBody = z.object({
  userId: z.string().min(1).max(200),
  role: roleSchema,
  scopeType: z.enum(SCOPE_TYPES).default("INSTITUTION"),
  scopeId: z.string().max(200).optional().default(""),
});

router.post(
  "/api/v1/institutions/:orgId/role-assignments",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.roles.manage");
    requireWritable(ctx);
    const body = parse(roleAssignmentBody, req.body);
    const actorRole = actorTopRole(ctx);
    if (!actorRole || !canGrantRole(actorRole, body.role)) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot grant a role at or above your own rank.",
      );
    }
    const scopeId = body.scopeType === "INSTITUTION" ? "" : body.scopeId;
    if (body.scopeType !== "INSTITUTION" && !scopeId) {
      throw new ValidationError(
        "SCOPE_ID_REQUIRED",
        "Scoped assignments need a scopeId.",
      );
    }
    if (body.scopeType === "DEPARTMENT") {
      await validateInvitationScope(ctx.organizationId, { departmentId: scopeId });
    } else if (body.scopeType === "PROGRAM") {
      await validateInvitationScope(ctx.organizationId, { programId: scopeId });
    } else if (body.scopeType === "COHORT") {
      await validateInvitationScope(ctx.organizationId, { cohortId: scopeId });
    }
    const targetMember = await db.organizationMember.findFirst({
      where: {
        organizationId: ctx.organizationId, userId: body.userId,
        status: "active",
      },
      select: { id: true },
    });
    if (!targetMember) {
      throw new ValidationError(
        "NOT_INSTITUTION_MEMBER",
        "User must be an active institution member first.",
      );
    }
    const row = await db.$transaction(async (tx) => {
      let created;
      if (body.scopeType === "INSTITUTION") {
        await setInstitutionRole(
          tx, ctx.organizationId, body.userId, body.role, req.user!.id,
        );
        created = await tx.institutionRoleAssignment.findFirstOrThrow({
          where: {
            organizationId: ctx.organizationId, userId: body.userId,
            role: body.role, scopeType: "INSTITUTION", status: "ACTIVE",
          },
        });
      } else {
        created = await tx.institutionRoleAssignment.upsert({
          where: {
            organizationId_userId_role_scopeType_scopeId: {
              organizationId: ctx.organizationId, userId: body.userId,
              role: body.role, scopeType: body.scopeType, scopeId,
            },
          },
          update: { status: "ACTIVE", assignedById: req.user!.id },
          create: {
            organizationId: ctx.organizationId, userId: body.userId,
            role: body.role, scopeType: body.scopeType, scopeId,
            assignedById: req.user!.id,
          },
        });
      }
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole, action: "institution.role.assign",
        targetType: "role_assignment", targetId: created.id,
        metadata: {
          userId: body.userId, role: body.role,
          scopeType: body.scopeType, scopeId,
        },
        ...auditMeta(req),
      });
      return created;
    });
    res.status(201).json({
      item: {
        id: row.id, userId: row.userId, role: row.role,
        scopeType: row.scopeType, scopeId: row.scopeId, status: row.status,
      },
    });
  }),
);

router.delete(
  "/api/v1/institutions/:orgId/role-assignments/:assignmentId",
  requireAuth, sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const ctx = await loadInstitutionContext(idParam(req, "orgId"), req.user!.id);
    requirePerm(ctx, "institution.roles.manage");
    requireWritable(ctx);
    const assignment = await db.institutionRoleAssignment.findFirst({
      where: {
        id: idParam(req, "assignmentId"),
        organizationId: ctx.organizationId,
      },
    });
    if (!assignment) {
      throw new NotFoundError("ROLE_ASSIGNMENT_NOT_FOUND", "Role assignment not found.");
    }
    const actorRole = actorTopRole(ctx);
    if (
      !actorRole ||
      !canManageMemberRole(actorRole, assignment.role as InstitutionRole)
    ) {
      throw new ForbiddenError(
        "MEMBER_ESCALATION",
        "You cannot revoke a role at or above your own rank.",
      );
    }
    if (
      assignment.role === "INSTITUTION_OWNER" &&
      assignment.scopeType === "INSTITUTION" &&
      assignment.status === "ACTIVE"
    ) {
      await assertNotFinalOwner(ctx.organizationId, assignment.userId);
    }
    await db.$transaction(async (tx) => {
      await tx.institutionRoleAssignment.update({
        where: { id: assignment.id }, data: { status: "REVOKED" },
      });
      await auditInstitution(tx, {
        organizationId: ctx.organizationId, actorId: req.user!.id,
        actorRole, action: "institution.role.revoke",
        targetType: "role_assignment", targetId: assignment.id,
        metadata: {
          userId: assignment.userId, role: assignment.role,
          scopeType: assignment.scopeType, scopeId: assignment.scopeId,
        },
        ...auditMeta(req),
      });
    });
    res.json({ item: { id: assignment.id, status: "REVOKED" } });
  }),
);
