import { createHash, randomBytes } from "node:crypto";
import { db } from "../../lib/db.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError,
} from "../../shared/errors.js";
import {
  canTransitionApplication, cleanText, notifyTx, orgMembership,
  type ApplicationStatus, type OrgRole,
} from "../jobs/core.js";

// B06 recruitment core: permission matrix + centralized tenant policies,
// pipeline stage machine (mapped onto the B05 candidate status machine),
// audit + notification helpers, DTO allowlists, sensitive-content guards.
// Every recruitment handler MUST authorize through here; frontend org/job
// ids are never trusted — membership + scope are re-derived per request.

export const PERMISSIONS = [
  "org.manage", "org.transfer", "members.manage",
  "jobs.create", "jobs.publish", "jobs.edit",
  "team.manage", "candidates.review", "pipeline.move",
  "evaluations.submit", "interviews.schedule",
  "offers.create", "offers.approve", "hiring.confirm",
  "analytics.view", "documents.view", "notes.manage", "export",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** "yes" = org-wide, "limited" = scoped (see LIMITED_DEFINITIONS), absent = no. */
export type Grant = "yes" | "limited";
export const PERMISSION_MATRIX: Record<OrgRole, Partial<Record<Permission, Grant>>> = {
  owner: Object.fromEntries(PERMISSIONS.map((p) => [p, "yes"])),
  admin: Object.fromEntries(
    PERMISSIONS.filter((p) => p !== "org.transfer").map((p) => [p, "yes"]),
  ),
  recruiter: {
    "jobs.create": "yes", "jobs.publish": "yes", "jobs.edit": "yes",
    "team.manage": "limited", "candidates.review": "yes",
    "pipeline.move": "yes", "evaluations.submit": "yes",
    "interviews.schedule": "yes", "offers.create": "yes",
    "hiring.confirm": "limited", "analytics.view": "yes",
    "documents.view": "yes", "notes.manage": "yes", export: "yes",
  },
  hiring_manager: {
    "team.manage": "limited", "candidates.review": "yes",
    "pipeline.move": "yes", "evaluations.submit": "yes",
    "interviews.schedule": "yes", "offers.create": "limited",
    "offers.approve": "yes", "hiring.confirm": "yes",
    "analytics.view": "yes", "documents.view": "limited",
    "notes.manage": "yes", export: "limited",
  },
  interviewer: {
    "candidates.review": "limited", "evaluations.submit": "yes",
    "documents.view": "limited", "notes.manage": "limited",
  },
  viewer: {
    "candidates.review": "limited", "analytics.view": "limited",
  },
};

/** Precise meaning of every "limited" cell (also in docs/backend/B06). */
export const LIMITED_DEFINITIONS: Record<string, string> = {
  "recruiter.team.manage":
    "Only jobs the recruiter created or is an active hiring-team member of; may add/remove interviewer/viewer/recruiter team members; never changes organization roles and never removes owner/admin/hiring-manager team members.",
  "hiring_manager.team.manage":
    "Only jobs where the manager is an active hiring-team member; may add/remove interviewer/viewer team members only.",
  "hiring_manager.candidates/pipeline/evaluations/interviews/offers/hiring":
    "Candidate-level actions only for jobs where the manager is an active hiring-team member. Offer approval additionally requires the manager did not create the offer. Analytics covers hiring-team jobs only.",
  "hiring_manager.offers.create":
    "Draft offers only, for hiring-team jobs; sending requires an approved offer and the same job scope.",
  "hiring_manager.documents.view":
    "Submitted-application documents for hiring-team jobs only.",
  "hiring_manager.export":
    "Minimal-PII export for hiring-team jobs only.",
  "recruiter.hiring.confirm":
    "Only after the candidate accepted a sent offer, and only for jobs the recruiter created or is a hiring-team member of.",
  "interviewer.candidates.review":
    "Only applications for jobs where the interviewer is an active hiring-team member, is an interview participant, or is the assigned reviewer. Profile/answers/selected evidence only as submitted.",
  "interviewer.documents.view":
    "Resume/documents only when the hiring-team row grants canViewDocuments or the interviewer participates in an interview for that application.",
  "interviewer.notes.manage":
    "Own notes only, on applications they may review; team notes of others are readable, private notes are author-only for everyone.",
  "viewer.candidates.review":
    "Read-only pipeline summary (name, stage, tags, submitted date) for hiring-team jobs only. No contact details, documents, notes, evaluations, feedback or offers.",
  "viewer.analytics.view":
    "Aggregate counts for hiring-team jobs only; no candidate-level rows and no compensation data.",
};

export function grantFor(role: string, permission: Permission): Grant | null {
  return PERMISSION_MATRIX[role as OrgRole]?.[permission] ?? null;
}
export function permissionsForRole(role: string) {
  return PERMISSIONS.map((permission) => ({
    permission, grant: grantFor(role, permission) ?? "no",
  }));
}

export interface OrgContext {
  organizationId: string;
  userId: string;
  role: OrgRole;
  memberId: string;
  orgStatus: string;
  isDemo: boolean;
}

/** Active membership or 404 (non-members/suspended/removed learn nothing). */
export async function requireOrgContext(
  organizationId: string, userId: string,
): Promise<OrgContext> {
  const member = await orgMembership(organizationId, userId);
  if (!member) throw new NotFoundError("ORGANIZATION_NOT_FOUND", "Organization not found.");
  const org = await db.organization.findUnique({
    where: { id: organizationId }, select: { status: true, isDemo: true },
  });
  if (!org) throw new NotFoundError("ORGANIZATION_NOT_FOUND", "Organization not found.");
  return {
    organizationId, userId, role: member.role as OrgRole,
    memberId: member.id, orgStatus: org.status, isDemo: org.isDemo,
  };
}

export function requirePermission(ctx: OrgContext, permission: Permission): Grant {
  const grant = grantFor(ctx.role, permission);
  if (!grant)
    throw new ForbiddenError("PERMISSION_DENIED", `Your role (${ctx.role}) cannot perform ${permission}.`);
  return grant;
}

/** Suspended organizations are read-only for members (platform decision). */
export function requireOrgWritable(ctx: OrgContext) {
  if (ctx.orgStatus === "suspended")
    throw new ForbiddenError("ORGANIZATION_SUSPENDED", "This organization is suspended; recruitment actions are read-only.");
}

export async function isHiringTeamMember(jobId: string, userId: string) {
  return db.hiringTeamMember.findFirst({
    where: { jobId, userId, status: "active" },
  });
}

/**
 * Job scope check for a permission. Owner/admin/recruiter are org-wide for
 * their granted permissions; hiring_manager/interviewer/viewer are scoped
 * to hiring-team jobs (interviewer also participant/assigned applications,
 * handled in requireApplicationAccess).
 */
export async function requireJobScope(
  ctx: OrgContext, jobId: string, permission: Permission,
) {
  const grant = requirePermission(ctx, permission);
  const job = await db.job.findFirst({
    where: { id: jobId, organizationId: ctx.organizationId },
  });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  if (ctx.role === "owner" || ctx.role === "admin" || ctx.role === "recruiter") {
    if (permission === "team.manage" && ctx.role === "recruiter") {
      const team = await isHiringTeamMember(jobId, ctx.userId);
      if (!team && job.createdById !== ctx.userId)
        throw new ForbiddenError("TEAM_SCOPE_LIMITED", LIMITED_DEFINITIONS["recruiter.team.manage"]);
    }
    if (permission === "hiring.confirm" && ctx.role === "recruiter") {
      const team = await isHiringTeamMember(jobId, ctx.userId);
      if (!team && job.createdById !== ctx.userId)
        throw new ForbiddenError("HIRING_SCOPE_LIMITED", LIMITED_DEFINITIONS["recruiter.hiring.confirm"]);
    }
    return { job, grant, team: null };
  }
  const team = await isHiringTeamMember(jobId, ctx.userId);
  if (!team)
    throw new ForbiddenError("JOB_SCOPE_LIMITED", "You are not on the hiring team for this job.");
  return { job, grant, team };
}

/** Jobs visible to this member (org-wide roles vs hiring-team scoped). */
export async function visibleJobIds(ctx: OrgContext): Promise<string[] | null> {
  if (ctx.role === "owner" || ctx.role === "admin" || ctx.role === "recruiter")
    return null; // org-wide
  const rows = await db.hiringTeamMember.findMany({
    where: { organizationId: ctx.organizationId, userId: ctx.userId, status: "active" },
    select: { jobId: true },
  });
  return rows.map((r) => r.jobId);
}

const applicationInclude = {
  job: {
    select: {
      id: true, title: true, organizationId: true, status: true,
      positions: true, createdById: true, isDemo: true,
    },
  },
  snapshot: true,
  documents: true,
  evidenceSelections: true,
  answers: { orderBy: { createdAt: "asc" as const } },
  currentStage: true,
  assignedTo: { select: { id: true, name: true } },
  tags: { include: { tag: true } },
};
export type OrgApplication = NonNullable<Awaited<ReturnType<typeof loadOrgApplication>>>;

export async function loadOrgApplication(organizationId: string, applicationId: string) {
  return db.jobApplication.findFirst({
    where: {
      id: applicationId, source: "native", status: { not: "DRAFT" },
      job: { organizationId },
    },
    include: applicationInclude,
  });
}

/**
 * Central candidate-access policy. Drafts and other organizations'
 * applications are 404. Permission + job/application scope per matrix.
 */
export async function requireApplicationAccess(
  ctx: OrgContext, applicationId: string, permission: Permission,
) {
  requirePermission(ctx, permission);
  const app = await loadOrgApplication(ctx.organizationId, applicationId);
  if (!app || !app.job) throw new NotFoundError("APPLICATION_NOT_FOUND", "Application not found.");
  if (ctx.role === "owner" || ctx.role === "admin" || ctx.role === "recruiter") {
    if (permission === "hiring.confirm" && ctx.role === "recruiter") {
      const team = await isHiringTeamMember(app.job.id, ctx.userId);
      if (!team && app.job.createdById !== ctx.userId)
        throw new ForbiddenError("HIRING_SCOPE_LIMITED", LIMITED_DEFINITIONS["recruiter.hiring.confirm"]);
    }
    return app;
  }
  const team = await isHiringTeamMember(app.job.id, ctx.userId);
  if (team) return app;
  if (ctx.role === "interviewer") {
    if (app.assignedToId === ctx.userId) return app;
    const participant = await db.interviewParticipant.findFirst({
      where: { userId: ctx.userId, interview: { applicationId: app.id } },
    });
    if (participant) return app;
  }
  throw new ForbiddenError("CANDIDATE_SCOPE_LIMITED", "You do not have access to this candidate.");
}

/** Document policy (B06 tightening of the B05 foundation). */
export async function canViewApplicationDocuments(
  ctx: OrgContext, app: { id: string; job: { id: string } | null },
): Promise<boolean> {
  if (!app.job) return false;
  if (ctx.role === "viewer") return false;
  if (ctx.role === "owner" || ctx.role === "admin" || ctx.role === "recruiter") return true;
  const team = await isHiringTeamMember(app.job.id, ctx.userId);
  if (ctx.role === "hiring_manager") return Boolean(team);
  if (ctx.role === "interviewer") {
    if (team?.canViewDocuments) return true;
    const participant = await db.interviewParticipant.findFirst({
      where: { userId: ctx.userId, interview: { applicationId: app.id } },
    });
    return Boolean(participant);
  }
  return false;
}

// ---------- Pipeline stages ----------
export interface StageDef {
  key: string; label: string; candidateStatus: ApplicationStatus;
  candidateLabel: string; kind: "active" | "terminal";
}
export const DEFAULT_STAGES: StageDef[] = [
  { key: "applied", label: "Applied", candidateStatus: "SUBMITTED", candidateLabel: "Submitted", kind: "active" },
  { key: "screening", label: "Screening", candidateStatus: "UNDER_REVIEW", candidateLabel: "Under review", kind: "active" },
  { key: "shortlisted", label: "Shortlisted", candidateStatus: "SHORTLISTED", candidateLabel: "Shortlisted", kind: "active" },
  { key: "technical_assessment", label: "Technical Assessment", candidateStatus: "SHORTLISTED", candidateLabel: "Shortlisted", kind: "active" },
  { key: "technical_interview", label: "Technical Interview", candidateStatus: "INTERVIEW_SCHEDULED", candidateLabel: "Interview stage", kind: "active" },
  { key: "hr_interview", label: "HR Interview", candidateStatus: "INTERVIEW_SCHEDULED", candidateLabel: "Interview stage", kind: "active" },
  { key: "offer", label: "Offer", candidateStatus: "OFFERED", candidateLabel: "Offer received", kind: "active" },
  { key: "hired", label: "Hired", candidateStatus: "HIRED", candidateLabel: "Hired", kind: "terminal" },
  { key: "rejected", label: "Rejected", candidateStatus: "REJECTED", candidateLabel: "Not selected", kind: "terminal" },
  { key: "withdrawn", label: "Withdrawn", candidateStatus: "WITHDRAWN", candidateLabel: "Withdrawn", kind: "terminal" },
];
export const STAGE_KEYS = DEFAULT_STAGES.map((s) => s.key);
export function stageDef(key: string): StageDef | undefined {
  return DEFAULT_STAGES.find((s) => s.key === key);
}
/** Stage a B05 status lands in when no stage was recorded yet. */
export function stageKeyForStatus(status: string): string {
  switch (status) {
    case "SUBMITTED": return "applied";
    case "UNDER_REVIEW": return "screening";
    case "SHORTLISTED": return "shortlisted";
    case "INTERVIEW_SCHEDULED": return "technical_interview";
    case "COMPLETED": return "hr_interview";
    case "OFFERED": return "offer";
    case "HIRED": return "hired";
    case "REJECTED": return "rejected";
    case "WITHDRAWN": return "withdrawn";
    default: return "applied";
  }
}

/**
 * Movement rules: active↔active human moves; rejected from any
 * non-terminal stage (reason required by caller); withdrawn is
 * candidate-only; offer/hired are gated by real offer records (checked by
 * the move service, not here); terminal stages never move.
 */
export function canMoveStage(fromKey: string, toKey: string): boolean {
  const from = stageDef(fromKey);
  const to = stageDef(toKey);
  if (!from || !to || fromKey === toKey) return false;
  if (from.kind === "terminal") return false;
  if (toKey === "withdrawn") return false;
  return true;
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

/** Lazily create the job pipeline (default template) + criteria. Idempotent. */
export async function ensurePipeline(organizationId: string, jobId: string) {
  let pipeline = await db.recruitmentPipeline.findUnique({
    where: { jobId }, include: { stages: { orderBy: { position: "asc" } } },
  });
  if (!pipeline) {
    try {
      pipeline = await db.$transaction(async (tx) => {
        const created = await tx.recruitmentPipeline.create({
          data: { organizationId, jobId, name: "Default pipeline" },
        });
        await tx.pipelineStage.createMany({
          data: DEFAULT_STAGES.map((s, i) => ({
            pipelineId: created.id, organizationId, key: s.key,
            label: s.label, position: i, kind: s.kind,
            candidateStatus: s.candidateStatus, candidateLabel: s.candidateLabel,
          })),
        });
        return tx.recruitmentPipeline.findUniqueOrThrow({
          where: { id: created.id },
          include: { stages: { orderBy: { position: "asc" } } },
        });
      });
    } catch {
      pipeline = await db.recruitmentPipeline.findUniqueOrThrow({
        where: { jobId }, include: { stages: { orderBy: { position: "asc" } } },
      });
    }
  }
  // Assign stages to submitted applications that predate B06 / submission.
  const stageByKey = new Map(pipeline.stages.map((s) => [s.key, s]));
  const unassigned = await db.jobApplication.findMany({
    where: { jobId, status: { not: "DRAFT" }, currentStageId: null },
    select: { id: true, status: true, submittedAt: true },
    take: 500,
  });
  for (const app of unassigned) {
    const stage = stageByKey.get(stageKeyForStatus(app.status));
    if (!stage) continue;
    await db.jobApplication.updateMany({
      where: { id: app.id, currentStageId: null },
      data: { currentStageId: stage.id, stageEnteredAt: app.submittedAt ?? new Date() },
    });
  }
  await ensureCriteria(organizationId, jobId);
  return pipeline;
}

export const DEFAULT_CRITERIA = [
  { name: "Technical skills", description: "Job-relevant technical ability shown in submitted material and interviews." },
  { name: "Problem solving", description: "Structured approach to job-relevant problems." },
  { name: "Communication", description: "Clear written/verbal communication for the role." },
  { name: "Evidence quality", description: "Quality and relevance of explicitly shared evidence/projects." },
  { name: "Role fit", description: "Fit with the responsibilities and requirements of this job." },
];
export async function ensureCriteria(organizationId: string, jobId: string) {
  const count = await db.evaluationCriterion.count({ where: { jobId } });
  if (count > 0) return;
  await db.evaluationCriterion.createMany({
    data: DEFAULT_CRITERIA.map((c, i) => ({
      organizationId, jobId, name: c.name, description: c.description,
      weight: 1, maxScore: 5, position: i,
    })),
    skipDuplicates: true,
  });
}

// ---------- Audit + notifications ----------
const AUDIT_BLOCKED = /password|token|secret|resume|bytes|phone/i;
export function sanitizeAuditMetadata(meta: Record<string, unknown> | undefined) {
  if (!meta) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (AUDIT_BLOCKED.test(k)) continue;
    if (typeof v === "string") out[k] = v.slice(0, 300);
    else if (typeof v === "number" || typeof v === "boolean" || v === null) out[k] = v;
    else if (Array.isArray(v)) out[k] = v.slice(0, 50).map((x) => String(x).slice(0, 120));
  }
  return out;
}
export async function auditTx(
  tx: Tx,
  input: {
    organizationId: string; actorId?: string | null; action: string;
    entityType: string; entityId: string; metadata?: Record<string, unknown>;
  },
) {
  await tx.recruitmentAuditLog.create({
    data: {
      organizationId: input.organizationId, actorId: input.actorId ?? null,
      action: input.action, entityType: input.entityType,
      entityId: input.entityId,
      metadata: sanitizeAuditMetadata(input.metadata) as never,
    },
  });
}
export async function audit(input: Parameters<typeof auditTx>[1]) {
  await db.$transaction(async (tx) => auditTx(tx, input));
}

/** Notify hiring-team + org-wide recruiters/admins (deduped, no confidential payload). */
export async function notifyTeamTx(
  tx: Tx,
  input: {
    organizationId: string; jobId: string; type: string; text: string;
    href: string; dedupeBase: string; excludeUserId?: string;
  },
) {
  const [members, team] = await Promise.all([
    tx.organizationMember.findMany({
      where: {
        organizationId: input.organizationId, status: "active",
        role: { in: ["owner", "admin", "recruiter"] },
      },
      select: { userId: true },
    }),
    tx.hiringTeamMember.findMany({
      where: { jobId: input.jobId, status: "active" }, select: { userId: true },
    }),
  ]);
  const recipients = [...new Set([...members, ...team].map((r) => r.userId))]
    .filter((id) => id !== input.excludeUserId);
  for (const userId of recipients) {
    await notifyTx(tx, {
      userId, type: input.type, text: input.text, href: input.href,
      dedupeKey: `${input.dedupeBase}:${userId}`,
    });
  }
  return recipients.length;
}

// ---------- Sensitive-content guards ----------
const PROTECTED_TERMS = [
  "age", "gender", "religion", "religious", "caste", "race", "racial",
  "ethnicity", "ethnic", "disability", "disabled", "pregnancy", "pregnant",
  "marital", "sexual orientation", "national origin", "mother tongue",
  "date of birth", "birth date", "family status", "political",
];
export function containsProtectedTerm(text: string): string | null {
  const lower = ` ${text.toLowerCase()} `;
  for (const term of PROTECTED_TERMS) {
    const pattern = new RegExp(`(^|[^a-z])${term.replace(/ /g, "\\s+")}([^a-z]|$)`);
    if (pattern.test(lower)) return term;
  }
  return null;
}
/** Screening questions/tags must be job-related, never protected attributes. */
export function assertJobRelatedText(text: string, field: string) {
  const term = containsProtectedTerm(text);
  if (term)
    throw new ValidationError(
      "SENSITIVE_QUESTION",
      `${field} must be job-related; it references a protected attribute ("${term}"). Work-authorization questions should ask about authorization to work, not nationality or origin.`,
    );
}

export const REJECTION_REASONS = [
  "role_filled", "skills_mismatch", "experience_mismatch", "assessment",
  "interview", "compensation", "location", "other",
] as const;

// ---------- Stage movement service (shared by pipeline/bulk/decisions) ----------
export interface MoveInput {
  ctx: OrgContext;
  applicationId: string;
  toStageKey: string;
  candidateNote?: string;
  internalNote?: string;
  rejectionReasonCode?: string;
  version?: number;
  /** Set only by offer/hiring services after their own gates pass. */
  gateBypass?: "offer" | "hired";
}

export async function moveApplicationStage(input: MoveInput) {
  const { ctx } = input;
  requireOrgWritable(ctx);
  const app = await requireApplicationAccess(ctx, input.applicationId, "pipeline.move");
  const jobId = app.job!.id;
  const pipeline = await ensurePipeline(ctx.organizationId, jobId);
  const toStage = pipeline.stages.find((s) => s.key === input.toStageKey);
  if (!toStage) throw new ValidationError("STAGE_NOT_FOUND", "Unknown pipeline stage.");
  const fresh = await db.jobApplication.findUniqueOrThrow({
    where: { id: app.id }, include: { currentStage: true },
  });
  const fromKey = fresh.currentStage?.key ?? stageKeyForStatus(fresh.status);
  if (fromKey === input.toStageKey)
    return { id: fresh.id, status: fresh.status, stageKey: fromKey, version: fresh.version, idempotent: true };
  if (!canMoveStage(fromKey, input.toStageKey))
    throw new ConflictError("INVALID_STAGE_TRANSITION", `Cannot move ${fromKey} to ${input.toStageKey}.`);
  if (input.toStageKey === "offer" && input.gateBypass !== "offer") {
    const sent = await db.jobOffer.findFirst({
      where: { applicationId: fresh.id, status: { in: ["sent", "accepted"] } },
    });
    if (!sent)
      throw new ConflictError("OFFER_REQUIRED", "Send an approved offer before moving a candidate to the Offer stage.");
  }
  if (input.toStageKey === "hired" && input.gateBypass !== "hired")
    throw new ConflictError("HIRING_CONFIRMATION_REQUIRED", "Use confirm-hiring after the candidate accepts an offer.");
  if (input.toStageKey === "rejected") {
    if (!input.rejectionReasonCode || !(REJECTION_REASONS as readonly string[]).includes(input.rejectionReasonCode))
      throw new ValidationError("REJECTION_REASON_REQUIRED", "A human rejection decision needs a valid reason code.");
  }
  // Candidate-visible status: interview stages only claim INTERVIEW_SCHEDULED
  // when a real scheduled interview exists; otherwise shortlisted.
  let toStatus = toStage.candidateStatus as ApplicationStatus;
  if ((input.toStageKey === "technical_interview" || input.toStageKey === "hr_interview")) {
    const scheduled = await db.applicationInterview.findFirst({
      where: { applicationId: fresh.id, status: { in: ["scheduled", "reschedule_requested"] } },
    });
    if (!scheduled) {
      const completed = input.toStageKey === "hr_interview"
        ? await db.applicationInterview.findFirst({
            where: { applicationId: fresh.id, status: "completed" },
          })
        : null;
      toStatus = completed ? "COMPLETED" : "SHORTLISTED";
    }
  }
  if (toStatus !== fresh.status && !canTransitionApplication(fresh.status, toStatus))
    throw new ConflictError("INVALID_APPLICATION_TRANSITION", `Cannot move ${fresh.status} to ${toStatus}.`);

  const candidateNote = input.candidateNote ? cleanText(input.candidateNote, 2000) : null;
  const internalNote = input.internalNote ? cleanText(input.internalNote, 5000) : null;
  await db.$transaction(async (tx) => {
    const count = await tx.jobApplication.updateMany({
      where: {
        id: fresh.id, status: fresh.status,
        version: input.version ?? fresh.version,
      },
      data: {
        status: toStatus, currentStageId: toStage.id,
        stageEnteredAt: new Date(), version: { increment: 1 },
        ...(input.toStageKey === "rejected"
          ? { rejectionReasonCode: input.rejectionReasonCode }
          : {}),
      },
    });
    if (!count.count)
      throw new ConflictError("VERSION_CONFLICT", "Application changed; reload and retry.");
    await tx.applicationStageHistory.create({
      data: {
        organizationId: ctx.organizationId, applicationId: fresh.id,
        fromStageId: fresh.currentStageId, toStageId: toStage.id,
        fromStageKey: fromKey, toStageKey: input.toStageKey,
        actorId: ctx.userId, candidateNote, internalNote,
        dedupeKey: `stage:${fresh.id}:${fromKey}->${input.toStageKey}:${fresh.version}`,
      },
    });
    if (toStatus !== fresh.status) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId: fresh.id, fromStatus: fresh.status, toStatus,
          actorId: ctx.userId, actorKind: "organization",
          candidateNote, internalNote,
          dedupeKey: `app:${fresh.id}:${fresh.status}->${toStatus}:${fresh.version}`,
        },
      });
      await notifyTx(tx, {
        userId: fresh.candidateId, type: `application_${toStatus.toLowerCase()}`,
        text: `Your application for ${app.job!.title} moved to ${toStage.candidateLabel}.`,
        href: "/applications",
        dedupeKey: `app:${fresh.id}:${toStatus}:notify:${fresh.version}`,
      });
    }
    await auditTx(tx, {
      organizationId: ctx.organizationId, actorId: ctx.userId,
      action: "pipeline.move", entityType: "application", entityId: fresh.id,
      metadata: { jobId, fromStage: fromKey, toStage: input.toStageKey, toStatus },
    });
  });
  const updated = await db.jobApplication.findUniqueOrThrow({ where: { id: fresh.id } });
  return {
    id: updated.id, status: updated.status, stageKey: input.toStageKey,
    version: updated.version, idempotent: false,
  };
}

// ---------- Invitation tokens ----------
export function newInvitationToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: createHash("sha256").update(token).digest("hex") };
}
export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// ---------- DTOs ----------
export function candidateSummaryDto(
  app: {
    id: string; status: string; fullName: string; email: string;
    submittedAt: Date | null; updatedAt: Date; version: number;
    stageEnteredAt: Date | null; assignedToId: string | null;
    currentStage: { key: string; label: string } | null;
    assignedTo: { id: string; name: string } | null;
    tags: { tag: { id: string; name: string; color: string } }[];
    evidenceSelections: unknown[]; documents: unknown[];
  },
  opts: { limitedViewer?: boolean } = {},
) {
  return {
    id: app.id, status: app.status,
    stageKey: app.currentStage?.key ?? stageKeyForStatus(app.status),
    stageLabel: app.currentStage?.label ?? stageDef(stageKeyForStatus(app.status))?.label,
    candidateName: app.fullName || "Candidate",
    // Viewer-limited rows never carry contact details.
    email: opts.limitedViewer ? null : app.email,
    submittedAt: app.submittedAt, updatedAt: app.updatedAt,
    stageEnteredAt: app.stageEnteredAt, version: app.version,
    assignedTo: app.assignedTo,
    tags: app.tags.map((t) => ({ id: t.tag.id, name: t.tag.name, color: t.tag.color })),
    evidenceCount: app.evidenceSelections.length,
    documentCount: app.documents.length,
    href: `/hire/applications/${app.id}`,
  };
}
