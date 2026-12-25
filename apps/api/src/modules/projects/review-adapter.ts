import { randomUUID } from "node:crypto";
import { db } from "../../lib/db.js";
import {
  ConflictError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { isSafeExternalUrl, sanitizeString } from "../../shared/security.js";
import {
  evaluateAchievements,
  recordActivity,
  type DbLike,
} from "../activity/service.js";
import { createReviewRequest } from "../reviews/core.js";
import {
  findOwnEnrollment,
  isGithubRepoUrl,
  readinessFor,
  serializeSubmission,
} from "./service.js";

// B02 review adapter — the boundary between project workspaces and the
// existing contribution review/evidence engine (Submission /
// SubmissionRevision / ReviewFeedback / SkillEvidence + the reviewer
// decision endpoint in modules/phase2).
//
// B02 deliberately does NOT build a second review workflow: a project
// submission is a Submission row with projectEnrollmentId set (taskId
// null), revisions are immutable SubmissionRevision rows, feedback is
// ReviewFeedback, and acceptance issues exactly one SkillEvidence through
// the same decision transaction. B03 will unify the review engine; it
// should replace this adapter's internals (and the phase2 decision
// handler's call into applyProjectDecision) without changing project APIs.

export interface ProjectRevisionInput {
  repositoryUrl: string;
  deploymentUrl?: string | null;
  readmeUrl?: string | null;
  summary: string;
  artifacts?: string;
  acSelf?: number;
}

export async function submissionState(userId: string, idOrSlug: string) {
  const { row, enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const [submission, readinessResult] = await Promise.all([
    db.submission.findUnique({
      where: { projectEnrollmentId: enrollment.id },
      include: {
        revisions: { orderBy: { n: "asc" } },
        feedback: { where: { visibility: "published" }, orderBy: { createdAt: "asc" } },
        evidence: true,
      },
    }),
    readinessFor(row, enrollment),
  ]);
  const status = submission?.status ?? null;
  return {
    submission: serializeSubmission(submission),
    readiness: readinessResult.readiness,
    progress: {
      ...readinessResult.progress,
      submissionStatus: status,
      verified: Boolean(enrollment.verifiedAt),
      evidenceId: submission?.evidence?.id ?? null,
    },
    eligible:
      readinessResult.readiness.ready &&
      (status === null || status === "claimed" || status === "changes-requested"),
    eligibilityNote:
      status === "accepted"
        ? "Accepted and verified — evidence issued."
        : status === "submitted" || status === "under-review"
          ? "Under review; new revisions unlock if changes are requested."
          : status === "rejected"
            ? "Rejected by a reviewer; contact support before resubmitting."
            : readinessResult.readiness.ready
              ? "All checks pass — you can submit for review."
              : "Complete the missing checks to become eligible.",
  };
}

/**
 * Create the project submission (first time) or append an immutable
 * revision (after changes-requested). Eligibility is enforced server-side
 * against the candidate URLs/summary, in one transaction with the
 * enrollment URL update + activity.
 */
export async function submitProjectRevision(
  userId: string,
  idOrSlug: string,
  input: ProjectRevisionInput,
) {
  if (!isGithubRepoUrl(input.repositoryUrl)) {
    throw new ValidationError(
      "INVALID_REPOSITORY_URL",
      "Repository URL must look like https://github.com/owner/repo.",
    );
  }
  for (const [field, value] of [
    ["deploymentUrl", input.deploymentUrl],
    ["readmeUrl", input.readmeUrl],
  ] as const) {
    if (value && !isSafeExternalUrl(value)) {
      throw new ValidationError(
        "INVALID_URL",
        `${field} must be a safe public http(s) URL.`,
      );
    }
  }
  const { row, enrollment } = await findOwnEnrollment(userId, idOrSlug);
  if (enrollment.verifiedAt || enrollment.status === "completed") {
    throw new ConflictError(
      "PROJECT_VERIFIED",
      "This project is already verified; no further revisions are accepted.",
    );
  }
  const existing = await db.submission.findUnique({
    where: { projectEnrollmentId: enrollment.id },
    include: { revisions: { select: { id: true } } },
  });
  if (
    existing &&
    !["claimed", "changes-requested"].includes(existing.status)
  ) {
    throw new ConflictError(
      "INVALID_STATE",
      existing.status === "accepted"
        ? "Already accepted and verified."
        : "A submission is already under review.",
      { status: existing.status },
    );
  }
  const { readiness } = await readinessFor(row, enrollment, {
    repositoryUrl: input.repositoryUrl,
    deploymentUrl: input.deploymentUrl ?? null,
    readmeUrl: input.readmeUrl ?? null,
    summary: input.summary,
  });
  if (!readiness.ready) {
    throw new ValidationError(
      "NOT_ELIGIBLE",
      "Submission checks are incomplete.",
      { missing: readiness.missing, checks: readiness.checks },
    );
  }

  const submissionId =
    existing?.id ??
    `SUB-PRJ-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
  try {
    const result = await db.$transaction(async (tx) => {
      const submission =
        existing ??
        (await tx.submission.create({
          data: {
            id: submissionId,
            projectEnrollmentId: enrollment.id,
            contributorId: userId,
            status: "claimed",
            criteria: Array(10).fill(false),
          },
          include: { revisions: { select: { id: true } } },
        }));
      const revision = await tx.submissionRevision.create({
        data: {
          submissionId: submission.id,
          n: submission.revisions.length + 1,
          repositoryUrl: input.repositoryUrl,
          deploymentUrl: input.deploymentUrl ?? null,
          readmeUrl: input.readmeUrl ?? null,
          summary: sanitizeString(input.summary.trim()),
          artifacts: sanitizeString(input.artifacts ?? ""),
          acSelf: input.acSelf ?? 0,
        },
      });
      await tx.submission.update({
        where: { id: submission.id },
        data: { status: "submitted" },
      });
      // B03: project revisions open a cycle in the same unified engine.
      await createReviewRequest(tx, {
        submissionId: submission.id,
        revisionId: revision.id,
        revisionN: revision.n,
        domain: "project",
        contributorId: userId,
        title: row.title,
        contributorHref: `/projects/${row.slug}`,
      });
      await tx.projectEnrollment.update({
        where: { id: enrollment.id },
        data: {
          repositoryUrl: input.repositoryUrl,
          deploymentUrl: input.deploymentUrl ?? enrollment.deploymentUrl,
          readmeUrl: input.readmeUrl ?? enrollment.readmeUrl,
          summary: sanitizeString(input.summary.trim()),
          lastActivityAt: new Date(),
        },
      });
      await recordActivity(tx, {
        userId,
        type: "project_submitted",
        entityType: "project_enrollment",
        entityId: enrollment.id,
        title: row.title,
        idempotencyKey: `project_submitted:${revision.id}`,
        occurredAt: revision.createdAt,
        metadata: {
          projectId: row.id,
          slug: row.slug,
          enrollmentId: enrollment.id,
          submissionId: submission.id,
          revision: revision.n,
        },
      });
      await recordActivity(tx, {
        userId,
        type: "review_requested",
        entityType: "submission",
        entityId: submission.id,
        title: row.title,
        idempotencyKey: `review_requested:${revision.id}`,
        occurredAt: revision.createdAt,
        metadata: { projectId: row.id, slug: row.slug, n: revision.n },
      });
      await recordActivity(tx, {
        userId,
        type: "submission_revision",
        entityType: "submission",
        entityId: submission.id,
        title: row.title,
        idempotencyKey: `submission_revision:${revision.id}`,
        occurredAt: revision.createdAt,
        metadata: { projectId: row.id, slug: row.slug, n: revision.n },
      });
      await evaluateAchievements(tx, userId);
      return { submissionId: submission.id, revision };
    });
    const state = await submissionState(userId, row.id);
    return { ...result, ...state };
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError(
        "SUBMISSION_CONFLICT",
        "A submission already exists for this project; refresh and retry.",
      );
    }
    throw err;
  }
}

/**
 * Decision side-effects for project submissions, called by the shared
 * reviewer decision handler inside its transaction (B03 boundary).
 * Acceptance completes + verifies the enrollment exactly once (guarded by
 * verifiedAt null check inside the transaction); other decisions return
 * the enrollment to active so progress unlocks for fixes.
 */
export async function applyProjectDecision(
  tx: DbLike,
  args: {
    enrollmentId: string;
    contributorId: string;
    decision: "accepted" | "changes-requested" | "rejected";
    submissionId: string;
    revisionCount: number;
  },
): Promise<{ projectId: string; slug: string; title: string } | null> {
  const enrollment = await tx.projectEnrollment.findUnique({
    where: { id: args.enrollmentId },
    include: { project: { select: { id: true, slug: true, title: true } } },
  });
  if (!enrollment) return null;
  const now = new Date();
  if (args.decision === "accepted") {
    await tx.projectEnrollment.updateMany({
      where: { id: enrollment.id, verifiedAt: null },
      data: {
        status: "completed",
        completedAt: enrollment.completedAt ?? now,
        verifiedAt: now,
        lastActivityAt: now,
      },
    });
    await recordActivity(tx, {
      userId: args.contributorId,
      type: "project_verified",
      entityType: "project_enrollment",
      entityId: enrollment.id,
      title: enrollment.project.title,
      idempotencyKey: `project_verified:${enrollment.id}`,
      occurredAt: now,
      metadata: {
        projectId: enrollment.project.id,
        slug: enrollment.project.slug,
        enrollmentId: enrollment.id,
        submissionId: args.submissionId,
      },
    });
  } else {
    await tx.projectEnrollment.update({
      where: { id: enrollment.id },
      data: { status: "active", lastActivityAt: now },
    });
  }
  await recordActivity(tx, {
    userId: args.contributorId,
    type: "project_review_decision",
    entityType: "project_enrollment",
    entityId: enrollment.id,
    title: enrollment.project.title,
    idempotencyKey: `project_review_decision:${args.submissionId}:${args.decision}:${args.revisionCount}`,
    occurredAt: now,
    metadata: {
      projectId: enrollment.project.id,
      slug: enrollment.project.slug,
      enrollmentId: enrollment.id,
      submissionId: args.submissionId,
      decision: args.decision,
    },
  });
  return { projectId: enrollment.project.id, slug: enrollment.project.slug, title: enrollment.project.title };
}
