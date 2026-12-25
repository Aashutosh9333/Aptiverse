// B14 institutions service: tenant context + scoped authorization,
// DTOs, audit/notification helpers, progress/gradebook/completion
// assembly from real rows. PostgreSQL is authoritative; every handler
// re-derives membership + scope per request — org/cohort ids from the
// client are never trusted (non-members get an indistinguishable 404).
import type { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import {
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors.js";
import { audit } from "../audit/core.js";
import { notifyTx } from "../jobs/core.js";
import {
  ROLE_PERMISSIONS,
  ROLE_RANK,
  calculateGradebook,
  isInstitutionRole,
  iso,
  roleHasPermission,
  round2,
  settingsWithDefaults,
  summarizeAttendance,
  type AttendanceStatus,
  type GradeCell,
  type GradeStatus,
  type InstitutionPermission,
  type InstitutionRole,
  type InstitutionSettings,
} from "./core.js";

export type Tx = Prisma.TransactionClient;
export type DbLike = typeof db | Tx;

export interface RoleGrant {
  role: InstitutionRole;
  scopeType: string;
  scopeId: string;
}

export interface InstitutionContext {
  organizationId: string;
  userId: string;
  memberId: string;
  orgStatus: string;
  isDemo: boolean;
  capabilities: string[];
  profileId: string;
  settings: InstitutionSettings;
  grants: RoleGrant[];
  /** Active cohort memberships inside this institution: cohortId -> role. */
  cohortRoles: Map<string, InstitutionRole>;
  /** Highest INSTITUTION-scope role, if any. */
  institutionRole: InstitutionRole | null;
  maxRank: number;
}

export interface ScopeRef {
  departmentId?: string | null;
  programId?: string | null;
  cohortId?: string | null;
  cohortDepartmentId?: string | null;
  cohortProgramId?: string | null;
  studentId?: string | null;
}

/**
 * Load tenant context or throw 404. A user who is not an active
 * OrganizationMember, or an organization without an InstitutionProfile,
 * is indistinguishable from a nonexistent institution.
 */
export async function loadInstitutionContext(
  organizationId: string,
  userId: string,
): Promise<InstitutionContext> {
  const member = await db.organizationMember.findFirst({
    where: { organizationId, userId, status: "active" },
    select: { id: true },
  });
  if (!member) {
    throw new NotFoundError("INSTITUTION_NOT_FOUND", "Institution not found.");
  }
  const [org, profile, assignments, memberships] = await Promise.all([
    db.organization.findUnique({
      where: { id: organizationId },
      select: { status: true, isDemo: true, capabilities: true },
    }),
    db.institutionProfile.findUnique({
      where: { organizationId },
      select: { id: true, settings: true },
    }),
    db.institutionRoleAssignment.findMany({
      where: { organizationId, userId, status: "ACTIVE" },
      select: { role: true, scopeType: true, scopeId: true },
    }),
    db.cohortMembership.findMany({
      where: {
        userId,
        status: "ACTIVE",
        cohort: { organizationId },
      },
      select: { cohortId: true, role: true },
    }),
  ]);
  if (!org || !profile) {
    throw new NotFoundError("INSTITUTION_NOT_FOUND", "Institution not found.");
  }
  const grants: RoleGrant[] = assignments
    .filter((a) => isInstitutionRole(a.role))
    .map((a) => ({
      role: a.role as InstitutionRole,
      scopeType: a.scopeType,
      scopeId: a.scopeId,
    }));
  const cohortRoles = new Map<string, InstitutionRole>();
  for (const m of memberships) {
    if (isInstitutionRole(m.role)) {
      cohortRoles.set(m.cohortId, m.role);
    }
  }
  let institutionRole: InstitutionRole | null = null;
  let maxRank = 0;
  for (const g of grants) {
    maxRank = Math.max(maxRank, ROLE_RANK[g.role]);
    if (
      g.scopeType === "INSTITUTION" &&
      (!institutionRole || ROLE_RANK[g.role] > ROLE_RANK[institutionRole])
    ) {
      institutionRole = g.role;
    }
  }
  for (const role of cohortRoles.values()) {
    maxRank = Math.max(maxRank, ROLE_RANK[role]);
  }
  return {
    organizationId,
    userId,
    memberId: member.id,
    orgStatus: org.status,
    isDemo: org.isDemo,
    capabilities: org.capabilities ?? [],
    profileId: profile.id,
    settings: settingsWithDefaults(profile.settings),
    grants,
    cohortRoles,
    institutionRole,
    maxRank,
  };
}

/** Cohort row + its institution context (404 for non-members). */
export async function loadCohortContext(cohortId: string, userId: string) {
  const cohort = await db.cohort.findUnique({ where: { id: cohortId } });
  if (!cohort) {
    throw new NotFoundError("COHORT_NOT_FOUND", "Cohort not found.");
  }
  const ctx = await loadInstitutionContext(cohort.organizationId, userId);
  return { cohort, ctx };
}

export function cohortScope(cohort: {
  id: string;
  departmentId: string | null;
  programId: string | null;
}): ScopeRef {
  return {
    cohortId: cohort.id,
    cohortDepartmentId: cohort.departmentId,
    cohortProgramId: cohort.programId,
    departmentId: cohort.departmentId,
    programId: cohort.programId,
  };
}

/**
 * Scoped permission check. Rules:
 * - *.own permissions require scope.studentId === actor.
 * - Cohort content (scope.cohortId set) via a non-cohort grant
 *   (INSTITUTION/DEPARTMENT/PROGRAM scope) requires a staff-rank role
 *   (>= MENTOR): a STUDENT/OBSERVER institution grant never opens
 *   another cohort's roster, grades or discussions. Students/observers
 *   reach cohort content only through their own cohort membership.
 * - DEPARTMENT/PROGRAM grants match the scope's department/program,
 *   including the cohort's department/program.
 */
export function can(
  ctx: InstitutionContext,
  permission: InstitutionPermission,
  scope: ScopeRef = {},
): boolean {
  if (permission.endsWith(".own") && scope.studentId !== ctx.userId) {
    return false;
  }
  for (const grant of ctx.grants) {
    if (!roleHasPermission(grant.role, permission)) continue;
    if (grant.scopeType === "INSTITUTION") {
      if (scope.cohortId && ROLE_RANK[grant.role] < ROLE_RANK.MENTOR) {
        continue;
      }
      return true;
    }
    if (grant.scopeType === "DEPARTMENT") {
      const dept = scope.cohortDepartmentId ?? scope.departmentId;
      if (dept && dept === grant.scopeId) {
        if (scope.cohortId && ROLE_RANK[grant.role] < ROLE_RANK.MENTOR) {
          continue;
        }
        return true;
      }
      continue;
    }
    if (grant.scopeType === "PROGRAM") {
      const prog = scope.cohortProgramId ?? scope.programId;
      if (prog && prog === grant.scopeId) {
        if (scope.cohortId && ROLE_RANK[grant.role] < ROLE_RANK.MENTOR) {
          continue;
        }
        return true;
      }
      continue;
    }
    if (grant.scopeType === "COHORT") {
      if (scope.cohortId && scope.cohortId === grant.scopeId) return true;
      continue;
    }
  }
  if (scope.cohortId) {
    const cohortRole = ctx.cohortRoles.get(scope.cohortId);
    if (cohortRole && roleHasPermission(cohortRole, permission)) {
      return true;
    }
  }
  return false;
}

export function requirePerm(
  ctx: InstitutionContext,
  permission: InstitutionPermission,
  scope: ScopeRef = {},
): void {
  if (!can(ctx, permission, scope)) {
    throw new ForbiddenError(
      "PERMISSION_DENIED",
      `Your institution role cannot perform ${permission} in this scope.`,
    );
  }
}

/** Suspended organizations are read-only for members (B06 pattern). */
export function requireWritable(ctx: InstitutionContext): void {
  if (ctx.orgStatus === "suspended") {
    throw new ForbiddenError(
      "ORGANIZATION_SUSPENDED",
      "This institution is suspended; academic actions are read-only.",
    );
  }
}

export function permissionsOf(ctx: InstitutionContext): InstitutionPermission[] {
  const out = new Set<InstitutionPermission>();
  for (const g of ctx.grants) {
    if (g.scopeType !== "INSTITUTION") continue;
    for (const p of ROLE_PERMISSIONS_LIST(g.role)) out.add(p);
  }
  return [...out];
}

function ROLE_PERMISSIONS_LIST(role: InstitutionRole) {
  return ROLE_PERMISSIONS[role];
}

/** Highest role the actor holds relevant to managing members. */
export function actorTopRole(ctx: InstitutionContext): InstitutionRole | null {
  let top: InstitutionRole | null = ctx.institutionRole;
  for (const g of ctx.grants) {
    if (!top || ROLE_RANK[g.role] > ROLE_RANK[top]) top = g.role;
  }
  return top;
}

// ---------------------------------------------------------------------------
// Audit + notifications
// ---------------------------------------------------------------------------

/** Tenant audit through the B10 hash-chained AdminAuditLog. The
 *  organizationId rides in metadata so the tenant audit view can scope
 *  by it; grade points/feedback are never written to audit metadata. */
export async function auditInstitution(
  tx: DbLike,
  input: {
    organizationId: string;
    actorId: string;
    actorRole?: string | null;
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Record<string, unknown>;
    requestId?: string | null;
    ip?: string | null;
  },
): Promise<void> {
  await audit(tx, {
    actorId: input.actorId,
    actorRole: input.actorRole ?? null,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: { organizationId: input.organizationId, ...(input.metadata ?? {}) },
    requestId: input.requestId ?? null,
    ip: input.ip ?? null,
  });
}

/** Preference-gated, deduped in-app notification (B05/B08 helper).
 *  Text is content-minimal: never grades, feedback or submission bodies. */
export async function notifyInstitution(
  tx: Tx,
  input: {
    userId: string;
    type: string;
    text: string;
    href: string;
    dedupeKey: string;
  },
): Promise<void> {
  await notifyTx(tx, input);
}

// ---------------------------------------------------------------------------
// DTOs
// ---------------------------------------------------------------------------

export function institutionDto(
  org: {
    id: string; slug: string; name: string; description: string;
    websiteUrl: string | null; status: string; isDemo: boolean;
    capabilities: string[]; createdAt: Date;
  },
  profile: {
    institutionType: string; displayName: string; description: string;
    website: string | null; location: string; academicTimezone: string;
    verificationStatus: string; verifiedAt: Date | null; settings: unknown;
  },
  ctx?: InstitutionContext,
) {
  return {
    id: org.id,
    slug: org.slug,
    name: org.name,
    displayName: profile.displayName,
    description: profile.description || org.description,
    institutionType: profile.institutionType,
    website: profile.website ?? org.websiteUrl,
    location: profile.location,
    academicTimezone: profile.academicTimezone,
    capabilities: org.capabilities ?? [],
    verificationStatus: profile.verificationStatus,
    verifiedAt: iso(profile.verifiedAt),
    status: org.status,
    isDemo: org.isDemo,
    settings: settingsWithDefaults(profile.settings),
    createdAt: iso(org.createdAt),
    ...(ctx
      ? {
          myRole: ctx.institutionRole,
          myCohortRoles: [...ctx.cohortRoles.entries()].map(
            ([cohortId, role]) => ({ cohortId, role }),
          ),
          permissions: permissionsOf(ctx),
        }
      : {}),
  };
}

export function departmentDto(d: {
  id: string; organizationId: string; name: string; code: string;
  description: string; headUserId: string | null; status: string;
  createdAt: Date; updatedAt: Date;
}) {
  return { ...d, createdAt: iso(d.createdAt), updatedAt: iso(d.updatedAt) };
}

export function programDto(p: {
  id: string; organizationId: string; departmentId: string | null;
  name: string; description: string; durationLabel: string;
  coordinatorUserId: string | null; objectives: string[]; status: string;
  createdAt: Date; updatedAt: Date;
}) {
  return { ...p, createdAt: iso(p.createdAt), updatedAt: iso(p.updatedAt) };
}

export function termDto(t: {
  id: string; organizationId: string; name: string; startsAt: Date;
  endsAt: Date; status: string; createdAt: Date; updatedAt: Date;
}) {
  return {
    ...t,
    startsAt: iso(t.startsAt), endsAt: iso(t.endsAt),
    createdAt: iso(t.createdAt), updatedAt: iso(t.updatedAt),
  };
}

export function cohortDto(
  c: {
    id: string; organizationId: string; departmentId: string | null;
    programId: string | null; termId: string | null; name: string;
    code: string; description: string; capacity: number | null;
    startsAt: Date | null; endsAt: Date | null; status: string;
    settings: unknown; createdAt: Date; updatedAt: Date;
  },
  counts?: { students: number; staff: number },
  myRole?: InstitutionRole | null,
) {
  return {
    id: c.id,
    organizationId: c.organizationId,
    departmentId: c.departmentId,
    programId: c.programId,
    termId: c.termId,
    name: c.name,
    code: c.code,
    description: c.description,
    capacity: c.capacity,
    startsAt: iso(c.startsAt),
    endsAt: iso(c.endsAt),
    status: c.status,
    settings: c.settings ?? {},
    createdAt: iso(c.createdAt),
    updatedAt: iso(c.updatedAt),
    ...(counts ? { counts } : {}),
    ...(myRole !== undefined ? { myRole } : {}),
  };
}

export function invitationDto(i: {
  id: string; organizationId: string; email: string; role: string;
  status: string; cohortId: string | null; departmentId: string | null;
  programId: string | null; expiresAt: Date; createdAt: Date;
}) {
  const status =
    i.status === "pending" && i.expiresAt <= new Date() ? "expired" : i.status;
  return {
    id: i.id,
    organizationId: i.organizationId,
    email: i.email,
    role: i.role,
    status,
    cohortId: i.cohortId,
    departmentId: i.departmentId,
    programId: i.programId,
    expiresAt: iso(i.expiresAt),
    createdAt: iso(i.createdAt),
  };
}

export function curriculumDto(c: {
  id: string; cohortId: string; kind: string; refId: string;
  title: string; required: boolean; position: number;
  startsAt: Date | null; dueAt: Date | null; createdAt: Date;
}) {
  return {
    ...c,
    startsAt: iso(c.startsAt), dueAt: iso(c.dueAt),
    createdAt: iso(c.createdAt),
  };
}

export function assignmentDto(a: {
  id: string; organizationId: string; cohortId: string;
  categoryId: string | null; createdById: string; title: string;
  instructions: string; type: string; maxPoints: number;
  rubric: unknown; resources: unknown; opensAt: Date | null;
  dueAt: Date | null; closesAt: Date | null; latePolicy: string;
  status: string; version: number; createdAt: Date; updatedAt: Date;
}) {
  return {
    ...a,
    opensAt: iso(a.opensAt), dueAt: iso(a.dueAt), closesAt: iso(a.closesAt),
    createdAt: iso(a.createdAt), updatedAt: iso(a.updatedAt),
  };
}

/** Student-visible grade shape: only RELEASED grades expose points and
 *  feedback. Anything else is reported as its status with null points —
 *  unreleased grades never leak through a DTO. */
export function gradeDtoForStudent(g: {
  id: string; assignmentId: string; studentId: string;
  pointsAwarded: number | null; status: string; feedback: string;
  releasedAt: Date | null; version: number;
}) {
  const released = g.status === "RELEASED";
  return {
    id: g.id,
    assignmentId: g.assignmentId,
    studentId: g.studentId,
    status: g.status,
    pointsAwarded: released ? g.pointsAwarded : null,
    feedback: released ? g.feedback : "",
    releasedAt: iso(g.releasedAt),
    version: g.version,
  };
}

export function gradeDtoForStaff(g: {
  id: string; assignmentId: string; studentId: string;
  submissionId: string | null; gradedById: string | null;
  pointsAwarded: number | null; status: string; feedback: string;
  releasedAt: Date | null; version: number; updatedAt: Date;
}) {
  return { ...g, releasedAt: iso(g.releasedAt), updatedAt: iso(g.updatedAt) };
}

export function eventDto(e: {
  id: string; organizationId: string; cohortId: string | null;
  type: string; title: string; description: string; startsAt: Date;
  endsAt: Date; location: string; status: string; createdAt: Date;
}) {
  return {
    ...e,
    startsAt: iso(e.startsAt), endsAt: iso(e.endsAt),
    createdAt: iso(e.createdAt),
  };
}

export function announcementDto(a: {
  id: string; cohortId: string; authorId: string; title: string;
  content: string; status: string; pinned: boolean;
  publishedAt: Date | null; createdAt: Date; updatedAt: Date;
}) {
  return {
    ...a,
    publishedAt: iso(a.publishedAt),
    createdAt: iso(a.createdAt), updatedAt: iso(a.updatedAt),
  };
}

export function completionDto(r: {
  id: string; cohortId: string; studentId: string; status: string;
  requirements: unknown; issuedById: string; issuedAt: Date;
  revokedAt: Date | null; revokeReason: string | null;
}) {
  return {
    ...r,
    issuedAt: iso(r.issuedAt), revokedAt: iso(r.revokedAt),
  };
}

// ---------------------------------------------------------------------------
// Progress from real catalogue data (Enrollment/TopicProgress/
// QuizAttempt/ProjectEnrollment). Percent definitions per kind:
// - LEARNING_PATH: completed topics / topics in path
// - COURSE: completed topics in course modules / topics in course
// - TOPIC: 100 when TopicProgress completed, else 0
// - QUIZ: best correct ratio is not stored per attempt set; percent =
//   100 when any correct attempt exists for the topic, else attempts>0
//   ? 50 : 0 — documented as attempt-based, answer keys never read.
// - PROJECT: 100 when ProjectEnrollment completedAt set, 50 when
//   enrolled/active, else 0
// - RESOURCE: no completion signal exists; percent null (listed only)
// ---------------------------------------------------------------------------

export interface CurriculumProgressItem {
  curriculumId: string;
  kind: string;
  refId: string;
  title: string;
  required: boolean;
  percent: number | null;
  detail: Record<string, unknown>;
}

export async function curriculumProgressFor(
  userId: string,
  items: {
    id: string; kind: string; refId: string; title: string;
    required: boolean;
  }[],
): Promise<{ items: CurriculumProgressItem[]; requiredPercent: number | null }> {
  const out: CurriculumProgressItem[] = [];
  for (const item of items) {
    let percent: number | null = null;
    let detail: Record<string, unknown> = {};
    if (item.kind === "LEARNING_PATH") {
      const [total, done, enrolled] = await Promise.all([
        db.topic.count({ where: { pathId: item.refId } }),
        db.topicProgress.count({
          where: {
            userId, status: "completed",
            topic: { pathId: item.refId },
          },
        }),
        db.enrollment.findUnique({
          where: { userId_pathId: { userId, pathId: item.refId } },
          select: { id: true },
        }),
      ]);
      percent = total > 0 ? round2((done / total) * 100) : null;
      detail = { topicsTotal: total, topicsCompleted: done, enrolled: Boolean(enrolled) };
    } else if (item.kind === "COURSE") {
      const [total, done] = await Promise.all([
        db.topic.count({
          where: { curriculumModule: { courseId: item.refId } },
        }),
        db.topicProgress.count({
          where: {
            userId, status: "completed",
            topic: { curriculumModule: { courseId: item.refId } },
          },
        }),
      ]);
      percent = total > 0 ? round2((done / total) * 100) : null;
      detail = { topicsTotal: total, topicsCompleted: done };
    } else if (item.kind === "TOPIC") {
      const progress = await db.topicProgress.findUnique({
        where: { userId_topicId: { userId, topicId: item.refId } },
        select: { status: true, completedAt: true },
      });
      percent = progress?.status === "completed" ? 100 : 0;
      detail = {
        status: progress?.status ?? "not-started",
        completedAt: iso(progress?.completedAt),
      };
    } else if (item.kind === "QUIZ") {
      const [attempts, correct] = await Promise.all([
        db.quizAttempt.count({ where: { userId, topicId: item.refId } }),
        db.quizAttempt.count({
          where: { userId, topicId: item.refId, correct: true },
        }),
      ]);
      percent = correct > 0 ? 100 : attempts > 0 ? 50 : 0;
      detail = { attempts, correctAttempts: correct };
    } else if (item.kind === "PROJECT") {
      const enrollment = await db.projectEnrollment.findUnique({
        where: { userId_projectId: { userId, projectId: item.refId } },
        select: { status: true, completedAt: true },
      });
      percent = enrollment?.completedAt ? 100 : enrollment ? 50 : 0;
      detail = {
        enrolled: Boolean(enrollment),
        status: enrollment?.status ?? null,
        completedAt: iso(enrollment?.completedAt),
      };
    } else {
      detail = { note: "Resource completion is not tracked." };
    }
    out.push({
      curriculumId: item.id, kind: item.kind, refId: item.refId,
      title: item.title, required: item.required, percent, detail,
    });
  }
  const required = out.filter((i) => i.required && i.percent !== null);
  const requiredPercent =
    required.length > 0
      ? round2(required.reduce((s, i) => s + (i.percent ?? 0), 0) / required.length)
      : null;
  return { items: out, requiredPercent };
}

// ---------------------------------------------------------------------------
// Gradebook assembly for one cohort (all students or one student).
// Cells exist for every published/closed assignment × active student;
// a missing AcademicGrade row reads as UNGRADED (or MISSING when past
// due with no submission, SUBMITTED when a submission awaits grading).
// ---------------------------------------------------------------------------

export async function gradebookFor(
  cohortId: string,
  settings: InstitutionSettings,
  studentId?: string,
) {
  const [assignments, categories, students] = await Promise.all([
    db.academicAssignment.findMany({
      where: { cohortId, status: { in: ["PUBLISHED", "CLOSED"] } },
      orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
    }),
    db.gradebookCategory.findMany({
      where: { cohortId },
      orderBy: { position: "asc" },
    }),
    db.cohortMembership.findMany({
      where: {
        cohortId, role: "STUDENT", status: "ACTIVE",
        ...(studentId ? { userId: studentId } : {}),
      },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { joinedAt: "asc" },
    }),
  ]);
  const assignmentIds = assignments.map((a) => a.id);
  const studentIds = students.map((s) => s.userId);
  const [grades, submissions] = await Promise.all([
    assignmentIds.length && studentIds.length
      ? db.academicGrade.findMany({
          where: {
            assignmentId: { in: assignmentIds },
            studentId: { in: studentIds },
          },
        })
      : Promise.resolve([]),
    assignmentIds.length && studentIds.length
      ? db.assignmentSubmission.findMany({
          where: {
            assignmentId: { in: assignmentIds },
            studentId: { in: studentIds },
          },
          select: { assignmentId: true, studentId: true, status: true, isLate: true },
        })
      : Promise.resolve([]),
  ]);
  const gradeByKey = new Map(grades.map((g) => [`${g.assignmentId}|${g.studentId}`, g]));
  const subByKey = new Map(submissions.map((s) => [`${s.assignmentId}|${s.studentId}`, s]));
  const now = new Date();
  const rows = students.map((student) => {
    const cells: GradeCell[] = assignments.map((a) => {
      const grade = gradeByKey.get(`${a.id}|${student.userId}`);
      const sub = subByKey.get(`${a.id}|${student.userId}`);
      let status: GradeStatus;
      if (grade) status = grade.status as GradeStatus;
      else if (sub) status = "SUBMITTED";
      else if (a.dueAt && a.dueAt < now) status = "MISSING";
      else status = "UNGRADED";
      return {
        assignmentId: a.id,
        categoryId: a.categoryId,
        maxPoints: a.maxPoints,
        status,
        pointsAwarded: grade?.pointsAwarded ?? null,
        dueAt: a.dueAt,
      };
    });
    const result = calculateGradebook({
      cells,
      categories: categories.map((c) => ({
        id: c.id, name: c.name, weight: c.weight,
      })),
      missingPolicy: settings.missingGradePolicy,
      now,
    });
    return {
      student: { id: student.user.id, name: student.user.name },
      cells: cells.map((cell, i) => ({
        ...cell,
        title: assignments[i].title,
        gradeId: gradeByKey.get(`${cell.assignmentId}|${student.userId}`)?.id ?? null,
        dueAt: iso(cell.dueAt),
      })),
      ...result,
    };
  });
  return {
    assignments: assignments.map(assignmentDto),
    categories: categories.map((c) => ({
      id: c.id, name: c.name, weight: c.weight, position: c.position,
    })),
    missingGradePolicy: settings.missingGradePolicy,
    students: rows,
  };
}

/** Attendance summary per student for a cohort (real records only). */
export async function attendanceFor(cohortId: string, studentId?: string) {
  const [sessions, students] = await Promise.all([
    db.attendanceSession.findMany({
      where: { cohortId, status: { in: ["OPEN", "CLOSED"] } },
      orderBy: { startsAt: "asc" },
    }),
    db.cohortMembership.findMany({
      where: {
        cohortId, role: "STUDENT", status: "ACTIVE",
        ...(studentId ? { userId: studentId } : {}),
      },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { joinedAt: "asc" },
    }),
  ]);
  const records = sessions.length && students.length
    ? await db.attendanceRecord.findMany({
        where: {
          sessionId: { in: sessions.map((s) => s.id) },
          studentId: { in: students.map((s) => s.userId) },
        },
      })
    : [];
  const byKey = new Map(records.map((r) => [`${r.sessionId}|${r.studentId}`, r]));
  return {
    sessions: sessions.map((s) => ({
      id: s.id, title: s.title, startsAt: iso(s.startsAt),
      endsAt: iso(s.endsAt), status: s.status,
    })),
    students: students.map((student) => {
      const statuses = sessions.map(
        (s) =>
          (byKey.get(`${s.id}|${student.userId}`)?.status ??
            "NOT_RECORDED") as AttendanceStatus,
      );
      return {
        student: { id: student.user.id, name: student.user.name },
        records: sessions.map((s, i) => ({
          sessionId: s.id, status: statuses[i],
        })),
        summary: summarizeAttendance(statuses),
      };
    }),
  };
}

/**
 * Completion eligibility for one student from real data: required
 * curriculum percent, gradebook total percent, attendance percent
 * against institution thresholds. A null percent (nothing counted yet)
 * never meets a positive threshold.
 */
export async function completionEligibility(
  cohortId: string,
  studentId: string,
  settings: InstitutionSettings,
) {
  const [curriculum, gradebook, attendance] = await Promise.all([
    db.cohortCurriculum.findMany({
      where: { cohortId },
      orderBy: { position: "asc" },
    }),
    gradebookFor(cohortId, settings, studentId),
    attendanceFor(cohortId, studentId),
  ]);
  const progress = await curriculumProgressFor(studentId, curriculum);
  const gradePercent = gradebook.students[0]?.totalPercent ?? null;
  const attendancePercent =
    attendance.students[0]?.summary.percent ?? null;
  const t = settings.completionThresholds;
  const checks = {
    curriculum: {
      percent: progress.requiredPercent,
      threshold: t.curriculumPercent,
      met:
        progress.requiredPercent !== null &&
        progress.requiredPercent >= t.curriculumPercent,
    },
    grades: {
      percent: gradePercent,
      threshold: t.gradePercent,
      met: gradePercent !== null && gradePercent >= t.gradePercent,
    },
    attendance: {
      percent: attendancePercent,
      threshold: t.attendancePercent,
      required: settings.attendanceRequired,
      met:
        !settings.attendanceRequired ||
        (attendancePercent !== null &&
          attendancePercent >= t.attendancePercent),
    },
  };
  return {
    studentId,
    eligible: checks.curriculum.met && checks.grades.met && checks.attendance.met,
    checks,
    curriculum: progress.items,
  };
}
