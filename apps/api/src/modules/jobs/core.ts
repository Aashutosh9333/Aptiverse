import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "../../lib/db.js";
import { shouldNotifyInApp } from "../settings/core.js";
import { env } from "../../config/env.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors.js";
import {
  deriveSkillVerification,
  normalizeSkillName,
  verificationFor,
  type SkillVerification,
} from "../profiles/core.js";

// B05 shared domain core for organizations / jobs / applications.
// B06 (recruiter) MUST reuse these models, transitions and DTO boundaries;
// it must not fork a competing application/job store.

export const JOB_STATUSES = ["DRAFT", "PUBLISHED", "PAUSED", "CLOSED", "ARCHIVED"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export const APPLICATION_STATUSES = [
  "DRAFT", "SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED",
  "COMPLETED", "OFFERED", "HIRED", "REJECTED", "WITHDRAWN",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const ORG_ROLES = ["owner", "admin", "recruiter", "hiring_manager", "interviewer", "viewer"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];
export const EMPLOYMENT_TYPES = ["full-time", "part-time", "internship", "contract", "freelance"] as const;
export const WORKPLACE_TYPES = ["remote", "hybrid", "on-site"] as const;
export const SCREENING_TYPES = [
  "short_text", "long_text", "yes_no", "single_choice", "multi_choice", "numeric", "url",
] as const;
export type ScreeningType = (typeof SCREENING_TYPES)[number];

export function slugify(raw: string): string {
  const base = raw.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return base.length >= 2 ? base : `${base || "item"}-x`;
}

export function cleanText(v: unknown, max = 5000): string {
  return String(v ?? "").replace(/<[^>]*>/g, "").trim().slice(0, max);
}

/** Only http(s) URLs; rejects javascript:/data:/protocol-relative. */
export function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function assertSafeUrl(raw: string | null | undefined, field: string): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const ok = safeUrl(raw);
  if (!ok) throw new ValidationError("INVALID_URL", `${field} must be an http(s) URL.`);
  return ok;
}

// ---------- Job publication lifecycle ----------
export const JOB_TRANSITIONS: Record<string, JobStatus[]> = {
  publish: ["PUBLISHED"],
  pause: ["PAUSED"],
  resume: ["PUBLISHED"],
  close: ["CLOSED"],
  archive: ["ARCHIVED"],
  reopen: ["PUBLISHED"],
};
const JOB_ALLOWED_FROM: Record<JobStatus, JobStatus[]> = {
  DRAFT: ["PUBLISHED", "ARCHIVED"],
  PUBLISHED: ["PAUSED", "CLOSED", "ARCHIVED"],
  PAUSED: ["PUBLISHED", "CLOSED", "ARCHIVED"],
  CLOSED: ["PUBLISHED", "ARCHIVED"],
  ARCHIVED: [],
};
export function canTransitionJob(from: string, to: JobStatus): boolean {
  return (JOB_ALLOWED_FROM[from as JobStatus] ?? []).includes(to);
}

/** Publicly listable / searchable. Expired published jobs are not eligible. */
export function isJobPubliclyEligible(
  job: { status: string; deadlineAt: Date | null },
  now = new Date(),
): boolean {
  return job.status === "PUBLISHED" && (!job.deadlineAt || job.deadlineAt > now);
}
export function jobAvailability(job: { status: string; deadlineAt: Date | null }, now = new Date()): string {
  if (job.status === "PUBLISHED" && job.deadlineAt && job.deadlineAt <= now) return "expired";
  return job.status.toLowerCase();
}

// ---------- Application lifecycle ----------
// Candidate may only withdraw (or discard a draft). Every other transition
// is an authorized organization action (B06 surface, foundation in B05).
// B06: active stages may move forward/backward by human decision (pipeline
// stages map onto these statuses); HIRED only from OFFERED, OFFERED only
// from shortlist/interview/completed, terminal states stay locked. Gated
// statuses additionally require real records (scheduled interview for
// INTERVIEW_SCHEDULED via org actions, sent offer for OFFERED, accepted
// offer for HIRED) — enforced in recruitment/offers services.
export const APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  DRAFT: ["SUBMITTED", "WITHDRAWN"],
  SUBMITTED: ["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED", "REJECTED", "WITHDRAWN"],
  UNDER_REVIEW: ["SUBMITTED", "SHORTLISTED", "INTERVIEW_SCHEDULED", "REJECTED", "WITHDRAWN"],
  SHORTLISTED: ["SUBMITTED", "UNDER_REVIEW", "INTERVIEW_SCHEDULED", "COMPLETED", "OFFERED", "REJECTED", "WITHDRAWN"],
  INTERVIEW_SCHEDULED: ["UNDER_REVIEW", "SHORTLISTED", "COMPLETED", "OFFERED", "REJECTED", "WITHDRAWN"],
  COMPLETED: ["SHORTLISTED", "INTERVIEW_SCHEDULED", "OFFERED", "REJECTED", "WITHDRAWN"],
  OFFERED: ["COMPLETED", "HIRED", "REJECTED", "WITHDRAWN"],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};
export function canTransitionApplication(from: string, to: ApplicationStatus): boolean {
  return (APPLICATION_TRANSITIONS[from as ApplicationStatus] ?? []).includes(to);
}
export const TERMINAL_APPLICATION_STATUSES = ["HIRED", "REJECTED", "WITHDRAWN"];

// ---------- Organization authorization ----------
export async function orgMembership(organizationId: string, userId: string) {
  return db.organizationMember.findFirst({
    where: { organizationId, userId, status: "active" },
  });
}
export async function requireOrgRole(
  organizationId: string,
  userId: string,
  roles: OrgRole[],
) {
  const member = await orgMembership(organizationId, userId);
  if (!member || !roles.includes(member.role as OrgRole)) {
    // 404-style for non-members avoids confirming private org structure;
    // members with insufficient role get an explicit 403.
    if (!member) throw new NotFoundError("ORGANIZATION_NOT_FOUND", "Organization not found.");
    throw new ForbiddenError("ORG_ROLE_REQUIRED", "Your organization role cannot do this.");
  }
  return member;
}
export const JOB_MANAGE_ROLES: OrgRole[] = ["owner", "admin", "recruiter"];
export const ORG_ADMIN_ROLES: OrgRole[] = ["owner", "admin"];

// ---------- DTOs (allowlist; never recruiter notes / other applicants) ----------
type JobRow = {
  id: string; slug: string; title: string; category: string; description: string;
  responsibilities: string[]; requirements: string[]; benefits: string[];
  employmentType: string; workplaceType: string; location: string;
  experienceMinYears: number; experienceMaxYears: number | null;
  salaryMin: number | null; salaryMax: number | null; currency: string;
  salaryPeriod: string; salaryVisible: boolean; status: string;
  applicationMethod: string; externalUrl: string | null; positions: number;
  publishedAt: Date | null; deadlineAt: Date | null; isDemo: boolean;
  createdAt: Date; updatedAt: Date;
  organization: { id: string; slug: string; name: string; industry: string; sizeLabel: string; headquarters: string; websiteUrl: string | null; verificationStatus: string; isDemo: boolean; description?: string };
  skills: { name: string; kind: string; position: number }[];
};
export function organizationPublicDto(o: JobRow["organization"] & { description?: string }) {
  return {
    id: o.id, slug: o.slug, name: o.name, description: o.description ?? "",
    industry: o.industry, sizeLabel: o.sizeLabel, headquarters: o.headquarters,
    websiteUrl: o.websiteUrl,
    // Platform verification, explicitly not a user-claimed badge.
    verification: o.verificationStatus,
    verified: o.verificationStatus === "verified",
    isDemo: o.isDemo,
    demoLabel: o.isDemo ? "Demo company (fictional)" : null,
  };
}
export function jobPublicDto(job: JobRow, extra: Record<string, unknown> = {}) {
  const now = new Date();
  return {
    id: job.id, slug: job.slug, title: job.title, category: job.category,
    description: job.description, responsibilities: job.responsibilities,
    requirements: job.requirements, benefits: job.benefits,
    employmentType: job.employmentType, workplaceType: job.workplaceType,
    location: job.location,
    experience: { minYears: job.experienceMinYears, maxYears: job.experienceMaxYears },
    salary: job.salaryVisible
      ? { min: job.salaryMin, max: job.salaryMax, currency: job.currency, period: job.salaryPeriod, visible: true }
      : { min: null, max: null, currency: job.currency, period: job.salaryPeriod, visible: false },
    status: job.status,
    availability: jobAvailability(job, now),
    acceptingApplications: isJobPubliclyEligible(job, now),
    applicationMethod: job.applicationMethod,
    externalUrl: job.applicationMethod === "external" ? job.externalUrl : null,
    positions: job.positions,
    publishedAt: job.publishedAt, deadlineAt: job.deadlineAt,
    isDemo: job.isDemo,
    demoLabel: job.isDemo ? "Demo vacancy (fictional) — not a real opening" : null,
    organization: organizationPublicDto(job.organization),
    skills: {
      required: job.skills.filter((s) => s.kind === "required").sort((a, b) => a.position - b.position).map((s) => s.name),
      preferred: job.skills.filter((s) => s.kind === "preferred").sort((a, b) => a.position - b.position).map((s) => s.name),
    },
    href: `/jobs/${job.id}`,
    createdAt: job.createdAt, updatedAt: job.updatedAt,
    ...extra,
  };
}
export const jobInclude = {
  organization: {
    select: {
      id: true, slug: true, name: true, description: true, industry: true,
      sizeLabel: true, headquarters: true, websiteUrl: true,
      verificationStatus: true, isDemo: true,
    },
  },
  skills: { select: { name: true, kind: true, position: true }, orderBy: { position: "asc" as const } },
};

// ---------- Deterministic explainable skill matching ----------
// Methodology (docs/backend/B05/skill-matching-methodology.md):
// required skills carry 70% of the score, preferred 30% (redistributed to
// whichever set exists). Per skill: Verified evidence = 1.0,
// Learning-backed = 0.8, Self-reported = 0.6, not represented = 0.
// "Not represented" means no Aptiverse signal — it never claims the
// candidate lacks the skill. The % is coverage of represented signals,
// NOT a probability of hiring, and is never used to auto-reject/shortlist.
export const MATCH_LEVEL_POINTS = { 3: 1, 2: 0.8, 1: 0.6 } as const;
export interface MatchSkillResult {
  name: string; kind: "required" | "preferred";
  representation: "verified" | "learning-backed" | "self-reported" | "not-represented";
  verificationLevel: 1 | 2 | 3 | null;
  verificationLabel: string | null;
  evidenceIds: string[]; learningSignals: string[];
  points: number;
}
export function computeMatch(
  jobSkills: { name: string; kind: string }[],
  claimed: Set<string>,
  verification: Map<string, SkillVerification>,
) {
  const results: MatchSkillResult[] = jobSkills.map((s) => {
    const key = normalizeSkillName(s.name);
    const v = verification.get(key);
    const isClaimed = claimed.has(key);
    if (!v && !isClaimed) {
      return {
        name: s.name, kind: s.kind as "required" | "preferred",
        representation: "not-represented" as const, verificationLevel: null,
        verificationLabel: null, evidenceIds: [], learningSignals: [], points: 0,
      };
    }
    const ver = v ?? verificationFor(verification, s.name);
    const representation =
      ver.level === 3 ? "verified" : ver.level === 2 ? "learning-backed" : "self-reported";
    return {
      name: s.name, kind: s.kind as "required" | "preferred",
      representation: representation as MatchSkillResult["representation"],
      verificationLevel: ver.level, verificationLabel: ver.label,
      evidenceIds: ver.evidenceIds, learningSignals: ver.learningSignals,
      points: MATCH_LEVEL_POINTS[ver.level],
    };
  });
  const avg = (rows: MatchSkillResult[]) =>
    rows.length ? rows.reduce((a, r) => a + r.points, 0) / rows.length : null;
  const required = results.filter((r) => r.kind === "required");
  const preferred = results.filter((r) => r.kind === "preferred");
  const reqAvg = avg(required);
  const prefAvg = avg(preferred);
  let coverage: number | null = null;
  if (reqAvg !== null && prefAvg !== null) coverage = reqAvg * 0.7 + prefAvg * 0.3;
  else if (reqAvg !== null) coverage = reqAvg;
  else if (prefAvg !== null) coverage = prefAvg;
  return {
    coveragePercent: coverage === null ? null : Math.round(coverage * 100),
    methodology:
      "Required skills 70% + preferred 30% (redistributed if one set is empty). " +
      "Per skill: Verified evidence 1.0, Learning-backed 0.8, Self-reported 0.6, " +
      "not represented on Aptiverse 0. This is signal coverage, not a hiring " +
      "probability, and is never used to auto-reject or auto-shortlist.",
    disclaimer:
      "“Not represented” means no Aptiverse signal was found; it does not mean you lack the skill.",
    required: { total: required.length, represented: required.filter((r) => r.points > 0).length, skills: required },
    preferred: { total: preferred.length, represented: preferred.filter((r) => r.points > 0).length, skills: preferred },
    gaps: results.filter((r) => r.points === 0).map((r) => ({
      name: r.name, kind: r.kind,
      suggestion: `Add ${r.name} to your portfolio skills, complete related learning/projects, or submit work for review to build evidence.`,
    })),
  };
}

export async function candidateSkillSignals(userId: string) {
  const portfolio = await db.portfolio.findUnique({
    where: { userId }, select: { id: true },
  });
  const [claimedRows, verification] = await Promise.all([
    portfolio
      ? db.portfolioSkill.findMany({ where: { portfolioId: portfolio.id }, select: { normalizedName: true } })
      : Promise.resolve([] as { normalizedName: string }[]),
    deriveSkillVerification(userId),
  ]);
  return {
    claimed: new Set(claimedRows.map((r) => r.normalizedName)),
    verification,
  };
}

export async function matchForJob(userId: string, jobId: string) {
  const job = await db.job.findUnique({
    where: { id: jobId },
    select: { id: true, skills: { select: { name: true, kind: true }, orderBy: { position: "asc" } } },
  });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const signals = await candidateSkillSignals(userId);
  return computeMatch(job.skills, signals.claimed, signals.verification);
}

// ---------- Screening answer validation ----------
export interface ScreeningQuestionShape {
  id: string; prompt: string; type: string; required: boolean;
  options: unknown; minValue: number | null; maxValue: number | null; maxLength: number | null;
}
export function validateScreeningAnswer(q: ScreeningQuestionShape, value: unknown): unknown {
  const empty = value === undefined || value === null || value === "" ||
    (Array.isArray(value) && value.length === 0);
  if (empty) {
    if (q.required) throw new ValidationError("SCREENING_REQUIRED", `Answer required: ${q.prompt}`);
    return null;
  }
  const options = Array.isArray(q.options) ? (q.options as string[]) : [];
  switch (q.type) {
    case "short_text":
    case "long_text": {
      if (typeof value !== "string") throw new ValidationError("SCREENING_INVALID", `Text answer expected: ${q.prompt}`);
      const max = q.maxLength ?? (q.type === "short_text" ? 500 : 5000);
      if (value.length > max) throw new ValidationError("SCREENING_TOO_LONG", `Answer exceeds ${max} characters: ${q.prompt}`);
      return cleanText(value, max);
    }
    case "yes_no":
      if (typeof value !== "boolean") throw new ValidationError("SCREENING_INVALID", `Yes/no answer expected: ${q.prompt}`);
      return value;
    case "single_choice":
      if (typeof value !== "string" || !options.includes(value))
        throw new ValidationError("SCREENING_INVALID", `Choose one of the listed options: ${q.prompt}`);
      return value;
    case "multi_choice": {
      if (!Array.isArray(value) || value.some((v) => typeof v !== "string" || !options.includes(v as string)))
        throw new ValidationError("SCREENING_INVALID", `Choose from the listed options: ${q.prompt}`);
      return [...new Set(value as string[])];
    }
    case "numeric": {
      const n = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(n)) throw new ValidationError("SCREENING_INVALID", `Numeric answer expected: ${q.prompt}`);
      if (q.minValue !== null && n < q.minValue) throw new ValidationError("SCREENING_RANGE", `Answer below minimum ${q.minValue}: ${q.prompt}`);
      if (q.maxValue !== null && n > q.maxValue) throw new ValidationError("SCREENING_RANGE", `Answer above maximum ${q.maxValue}: ${q.prompt}`);
      return n;
    }
    case "url": {
      const ok = typeof value === "string" ? safeUrl(value) : null;
      if (!ok) throw new ValidationError("SCREENING_INVALID", `Valid http(s) URL expected: ${q.prompt}`);
      return ok;
    }
    default:
      throw new ValidationError("SCREENING_INVALID", `Unknown question type: ${q.type}`);
  }
}

// ---------- Notifications + activity (transactional, deduped) ----------
type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];
export async function notifyTx(
  tx: Tx,
  input: { userId: string; type: string; text: string; href: string; dedupeKey: string },
) {
  if (!(await shouldNotifyInApp(tx, input.userId, input.type))) return;
  await tx.notification.upsert({
    where: { dedupeKey: input.dedupeKey },
    update: {},
    create: input,
  });
}
export async function activityTx(
  tx: Tx,
  input: { userId: string; type: string; entityId: string; title: string; idempotencyKey: string },
) {
  await tx.learningActivity.upsert({
    where: { userId_idempotencyKey: { userId: input.userId, idempotencyKey: input.idempotencyKey } },
    update: {},
    create: {
      userId: input.userId, type: input.type, entityType: "application",
      entityId: input.entityId, title: input.title, idempotencyKey: input.idempotencyKey,
    },
  });
}

// ---------- Signed short-lived document download tokens ----------
function docSecret(): string {
  return env.BETTER_AUTH_SECRET ?? "aptiverse-dev-document-secret";
}
export function signDocumentToken(documentId: string, userId: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${documentId}.${userId}.${exp}`;
  const sig = createHmac("sha256", docSecret()).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}
export function verifyDocumentToken(token: string, documentId: string): boolean {
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return false;
  let payload: string;
  try { payload = Buffer.from(payloadB64, "base64url").toString(); } catch { return false; }
  const expected = createHmac("sha256", docSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig); const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const [docId, , exp] = payload.split(".");
  return docId === documentId && Number(exp) > Math.floor(Date.now() / 1000);
}

export function pagination(query: Record<string, unknown>) {
  const page = Math.min(1000, Math.max(1, Number(query.page ?? 1) || 1));
  const limit = Math.min(50, Math.max(1, Number(query.limit ?? 20) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
export function pageMeta(total: number, page: number, limit: number) {
  return { total, page, limit, pageCount: Math.max(1, Math.ceil(total / limit)), hasMore: page * limit < total };
}
export { ConflictError };
