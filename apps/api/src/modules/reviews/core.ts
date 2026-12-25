import type { Prisma } from "@prisma/client";
import { shouldNotifyInApp } from "../settings/core.js";
import { sanitizeString } from "../../shared/security.js";
import type { DbLike } from "../activity/service.js";
import { RUBRIC_DEFS, rubricDefFor, type ReviewDomain } from "./rubrics.js";

// B03 engine core: rubric provisioning, review-request creation, audit
// activity and deduplicated notifications. Kept dependency-light so domain
// adapters (contribution revisions in phase2, project revisions in
// modules/projects/review-adapter) can open a review cycle inside their own
// submission transaction without import cycles.

export const REVIEW_DUE_HOURS = 48;
export const ASSIGNMENT_EXPIRY_HOURS = 48;
export const DEFAULT_REVIEWER_CAPACITY = 5;

export type RequestStatus =
  | "PENDING"
  | "ASSIGNED"
  | "IN_REVIEW"
  | "DECIDED"
  | "CANCELLED"
  | "EXPIRED";
export type ReviewOutcome = "ACCEPTED" | "CHANGES_REQUESTED" | "REJECTED";

/** Legacy Submission.status mirror of a request state (frontend contract). */
export function submissionStatusFor(
  status: RequestStatus,
  outcome?: ReviewOutcome | null,
): string {
  switch (status) {
    case "PENDING":
    case "ASSIGNED":
      return "submitted";
    case "IN_REVIEW":
      return "under-review";
    case "DECIDED":
      return outcome === "ACCEPTED"
        ? "accepted"
        : outcome === "REJECTED"
          ? "rejected"
          : "changes-requested";
    case "CANCELLED":
    case "EXPIRED":
      return "changes-requested";
  }
}

export function outcomeToLegacy(outcome: ReviewOutcome): string {
  return outcome === "ACCEPTED"
    ? "accepted"
    : outcome === "REJECTED"
      ? "rejected"
      : "changes-requested";
}
export function legacyToOutcome(decision: string): ReviewOutcome {
  return decision === "accepted"
    ? "ACCEPTED"
    : decision === "rejected"
      ? "REJECTED"
      : "CHANGES_REQUESTED";
}

/**
 * Idempotently provision the published rubric version for a domain.
 * Reference data only — never overwrites an existing version's criteria
 * (published versions are immutable; a rubric change is a new version).
 */
export async function ensureRubricVersion(
  tx: DbLike,
  domain: ReviewDomain,
): Promise<string> {
  const def = rubricDefFor(domain);
  const existing = await tx.reviewRubricVersion.findUnique({
    where: { id: def.versionId },
    select: { id: true },
  });
  if (existing) return existing.id;
  await tx.reviewRubric.upsert({
    where: { id: def.id },
    update: {},
    create: {
      id: def.id,
      domain: def.domain,
      title: def.title,
      description: def.description,
    },
  });
  await tx.reviewRubricVersion.createMany({
    data: [
      {
        id: def.versionId,
        rubricId: def.id,
        version: def.version,
        status: "published",
        passThreshold: def.passThreshold,
      },
    ],
    skipDuplicates: true,
  });
  await tx.reviewRubricCriterion.createMany({
    data: def.criteria.map((c, i) => ({
      id: `${def.versionId}-${c.key}`,
      rubricVersionId: def.versionId,
      key: c.key,
      title: c.title,
      description: c.description,
      required: c.required,
      weight: c.weight,
      maxScore: c.maxScore,
      feedbackRequired: c.feedbackRequired,
      position: i + 1,
    })),
    skipDuplicates: true,
  });
  return def.versionId;
}

/** Provision every domain rubric (seed + tests). Returns counts. */
export async function ensureAllRubrics(tx: DbLike) {
  for (const def of RUBRIC_DEFS) await ensureRubricVersion(tx, def.domain);
  return {
    rubrics: RUBRIC_DEFS.length,
    versions: RUBRIC_DEFS.length,
    criteria: RUBRIC_DEFS.reduce((a, r) => a + r.criteria.length, 0),
  };
}

export async function recordReviewActivity(
  tx: DbLike,
  input: {
    reviewRequestId: string;
    actorId?: string | null;
    type: string;
    dedupeKey?: string;
    metadata?: Prisma.InputJsonValue;
  },
): Promise<void> {
  await tx.reviewActivity.createMany({
    data: [
      {
        reviewRequestId: input.reviewRequestId,
        actorId: input.actorId ?? null,
        type: input.type,
        dedupeKey: input.dedupeKey ?? null,
        metadata: input.metadata ?? undefined,
      },
    ],
    skipDuplicates: true,
  });
}

/**
 * Transactional, deduplicated notification. Safe hrefs are internal paths
 * only; text is sanitized and never carries draft/private content.
 */
export async function notify(
  tx: DbLike,
  input: {
    userId: string;
    type: string;
    text: string;
    href: string;
    dedupeKey: string;
  },
): Promise<void> {
  if (!(await shouldNotifyInApp(tx as never, input.userId, input.type))) return;
  const href = input.href.startsWith("/") ? input.href : "/home";
  await tx.notification.createMany({
    data: [
      {
        userId: input.userId,
        type: input.type,
        text: sanitizeString(input.text).slice(0, 300),
        href,
        dedupeKey: input.dedupeKey,
      },
    ],
    skipDuplicates: true,
  });
}

/**
 * Open a review cycle for a freshly submitted revision, inside the caller's
 * transaction. Unique revisionId makes a duplicate cycle impossible.
 * Reviewers are NOT auto-assigned (no simulated review); the request waits
 * in the queue as PENDING until a human claims / is assigned.
 */
export async function createReviewRequest(
  tx: DbLike,
  input: {
    submissionId: string;
    revisionId: string;
    revisionN: number;
    domain: ReviewDomain;
    contributorId: string;
    title: string;
    contributorHref: string;
  },
) {
  const rubricVersionId = await ensureRubricVersion(tx, input.domain);
  const now = new Date();
  const request = await tx.reviewRequest.create({
    data: {
      submissionId: input.submissionId,
      revisionId: input.revisionId,
      revisionN: input.revisionN,
      domain: input.domain,
      contributorId: input.contributorId,
      rubricVersionId,
      status: "PENDING",
      dueAt: new Date(now.getTime() + REVIEW_DUE_HOURS * 3_600_000),
    },
  });
  await recordReviewActivity(tx, {
    reviewRequestId: request.id,
    actorId: input.contributorId,
    type: "REQUESTED",
    dedupeKey: `requested:${request.id}`,
    metadata: { domain: input.domain, revisionN: input.revisionN },
  });
  await notify(tx, {
    userId: input.contributorId,
    type: "review_requested",
    text: `Review requested for ${input.title} (revision ${input.revisionN}).`,
    href: input.contributorHref,
    dedupeKey: `review_requested:${request.id}`,
  });
  return request;
}
