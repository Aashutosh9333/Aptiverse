import type { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { sanitizeString } from "../../shared/security.js";
import {
  evaluateAchievements,
  recordActivity,
  type DbLike,
} from "../activity/service.js";
import { adapterFor, subjectInclude, type SubjectRow } from "./adapters.js";
import {
  ASSIGNMENT_EXPIRY_HOURS,
  DEFAULT_REVIEWER_CAPACITY,
  createReviewRequest,
  legacyToOutcome,
  notify,
  outcomeToLegacy,
  recordReviewActivity,
  submissionStatusFor,
  type RequestStatus,
  type ReviewOutcome,
} from "./core.js";
import {
  acceptanceAllowed,
  computeScore,
  criterionPassed,
  type ReviewDomain,
} from "./rubrics.js";

// B03 unified review engine service. PostgreSQL is authoritative: every
// transition runs in a transaction that locks the ReviewRequest row
// (SELECT … FOR UPDATE), checks state/eligibility, writes assignment /
// review / decision / evidence / activity / notifications atomically, and
// relies on unique constraints (one active assignment partial index, one
// decision per request, one evidence per submission/request/review) as the
// race backstop. No human review is ever simulated: requests wait PENDING
// until a real reviewer claims or is assigned.

export interface Actor {
  id: string;
  name: string;
  role?: string | null;
}

export const isReviewer = (actor: Actor) =>
  actor.role === "reviewer" || actor.role === "admin";
export const isAdmin = (actor: Actor) => actor.role === "admin";

export function assertReviewer(actor: Actor): void {
  if (!isReviewer(actor)) {
    throw new ForbiddenError("REVIEWER_ONLY", "Reviewer access required.");
  }
}

const requestInclude = {
  submission: {
    include: {
      ...subjectInclude,
      evidence: { select: { id: true } },
      revisions: { orderBy: { n: "asc" as const } },
    },
  },
  revision: true,
  contributor: { select: { id: true, name: true } },
  rubricVersion: {
    include: {
      rubric: { select: { id: true, domain: true, title: true } },
      criteria: { orderBy: { position: "asc" as const } },
    },
  },
  assignments: {
    orderBy: { assignedAt: "desc" as const },
    include: { reviewer: { select: { id: true, name: true } } },
  },
  reviews: {
    orderBy: { createdAt: "desc" as const },
    include: { criterionResults: true },
  },
  decision: true,
  evidence: { select: { id: true } },
} satisfies Prisma.ReviewRequestInclude;

type RequestRow = Prisma.ReviewRequestGetPayload<{
  include: typeof requestInclude;
}>;

async function lockRequest(tx: DbLike, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "ReviewRequest" WHERE id = ${id} FOR UPDATE`;
}

async function loadRequest(
  tx: DbLike,
  id: string,
): Promise<RequestRow | null> {
  return tx.reviewRequest.findUnique({
    where: { id },
    include: requestInclude,
  }) as Promise<RequestRow | null>;
}

/**
 * Resolve a path id that may be a ReviewRequest id, a Review id, or a legacy
 * Submission id (SUB-… / SUB-PRJ-…, case-insensitive) to a request id.
 * Legacy submission ids resolve to that submission's latest review cycle.
 */
export async function resolveRequestId(idOrSubmission: string): Promise<string> {
  const raw = idOrSubmission.trim();
  const byRequest = await db.reviewRequest.findUnique({
    where: { id: raw },
    select: { id: true },
  });
  if (byRequest) return byRequest.id;
  const byReview = await db.review.findUnique({
    where: { id: raw },
    select: { reviewRequestId: true },
  });
  if (byReview) return byReview.reviewRequestId;
  const submissionId = raw.toUpperCase();
  const latest = await db.reviewRequest.findFirst({
    where: { submissionId },
    orderBy: { revisionN: "desc" },
    select: { id: true },
  });
  if (latest) return latest.id;
  const submission = await db.submission.findUnique({
    where: { id: submissionId },
    select: { id: true, status: true },
  });
  if (submission) {
    throw new ConflictError(
      "NO_REVIEW_REQUEST",
      "This submission has no review cycle yet (no revision submitted).",
      { submissionId, status: submission.status },
    );
  }
  throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
}

function activeAssignment(row: RequestRow) {
  return row.assignments.find((a) => a.status === "ACTIVE") ?? null;
}

function assertCanView(actor: Actor, row: RequestRow): void {
  if (actor.id === row.contributorId || isReviewer(actor)) return;
  throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
}

async function assertCurrentRevision(tx: DbLike, row: RequestRow) {
  const latest = await tx.submissionRevision.findFirst({
    where: { submissionId: row.submissionId },
    orderBy: { n: "desc" },
    select: { n: true },
  });
  if (latest && latest.n > row.revisionN) {
    throw new ConflictError(
      "STALE_REVISION",
      "A newer revision exists; this review cycle can no longer be decided.",
      { revisionN: row.revisionN, latestRevisionN: latest.n },
    );
  }
}

// ---------------------------------------------------------------------------
// Reviewer profile / eligibility / workload
// ---------------------------------------------------------------------------

export async function getOrCreateProfile(tx: DbLike, userId: string) {
  return tx.reviewerProfile.upsert({
    where: { userId },
    update: {},
    create: { userId, available: true, capacity: DEFAULT_REVIEWER_CAPACITY, expertise: [] },
  });
}

export async function workloadFor(tx: DbLike, userId: string) {
  const [profile, active] = await Promise.all([
    getOrCreateProfile(tx, userId),
    tx.reviewAssignment.count({ where: { reviewerId: userId, status: "ACTIVE" } }),
  ]);
  return {
    available: profile.available,
    capacity: profile.capacity,
    expertise: profile.expertise,
    myActive: active,
    remaining: Math.max(0, profile.capacity - active),
    canClaim: profile.available && active < profile.capacity,
  };
}

/**
 * Server-side reviewer eligibility: role, not banned, never own work,
 * available, under capacity. Throws typed errors; returns workload.
 */
async function assertEligibleReviewer(
  tx: DbLike,
  reviewerId: string,
  row: { contributorId: string },
) {
  const user = await tx.user.findUnique({
    where: { id: reviewerId },
    select: { id: true, name: true, role: true, banned: true, banExpires: true },
  });
  if (!user) throw new NotFoundError("REVIEWER_NOT_FOUND", "Reviewer not found.");
  if (user.role !== "reviewer" && user.role !== "admin") {
    throw new ForbiddenError("REVIEWER_ONLY", "Reviewer access required.");
  }
  if (user.banned && (!user.banExpires || user.banExpires > new Date())) {
    throw new ForbiddenError("USER_BANNED", "This account is suspended.");
  }
  if (user.id === row.contributorId) {
    throw new ForbiddenError(
      "SELF_REVIEW_FORBIDDEN",
      "You cannot review your own submission.",
    );
  }
  const workload = await workloadFor(tx, reviewerId);
  if (!workload.available) {
    throw new ConflictError(
      "REVIEWER_UNAVAILABLE",
      "Reviewer is marked unavailable for reviews.",
    );
  }
  if (workload.myActive >= workload.capacity) {
    throw new ConflictError(
      "REVIEWER_AT_CAPACITY",
      "Reviewer is at their active review capacity.",
      { myActive: workload.myActive, capacity: workload.capacity },
    );
  }
  return { user, workload };
}

// ---------------------------------------------------------------------------
// Assignment expiry (lazy sweep; no background job, no auto-assignment)
// ---------------------------------------------------------------------------

export async function expireStaleAssignments(limit = 50): Promise<number> {
  const stale = await db.reviewAssignment.findMany({
    where: { status: "ACTIVE", expiresAt: { lt: new Date() } },
    select: { id: true, reviewRequestId: true },
    take: limit,
  });
  let expired = 0;
  for (const item of stale) {
    try {
      const did = await db.$transaction(async (tx) => {
        await lockRequest(tx, item.reviewRequestId);
        const assignment = await tx.reviewAssignment.findUnique({
          where: { id: item.id },
        });
        if (
          !assignment ||
          assignment.status !== "ACTIVE" ||
          assignment.expiresAt >= new Date()
        ) {
          return false;
        }
        const row = await loadRequest(tx, item.reviewRequestId);
        if (!row || row.status === "DECIDED") return false;
        const now = new Date();
        await tx.reviewAssignment.update({
          where: { id: assignment.id },
          data: { status: "EXPIRED", endedAt: now },
        });
        await tx.review.updateMany({
          where: { assignmentId: assignment.id, status: "DRAFT" },
          data: { status: "SUPERSEDED" },
        });
        await tx.reviewRequest.update({
          where: { id: row.id },
          data: { status: "PENDING", version: { increment: 1 } },
        });
        await tx.submission.update({
          where: { id: row.submissionId },
          data: { status: "submitted" },
        });
        await recordReviewActivity(tx, {
          reviewRequestId: row.id,
          actorId: assignment.reviewerId,
          type: "ASSIGNMENT_EXPIRED",
          dedupeKey: `assignment_expired:${assignment.id}`,
        });
        const ctx = adapterFor(row.submission as SubjectRow).context(
          row.submission as SubjectRow,
        );
        await notify(tx, {
          userId: assignment.reviewerId,
          type: "review_assignment_expired",
          text: `Your review assignment for ${ctx.title} expired and returned to the queue.`,
          href: "/reviews",
          dedupeKey: `assignment_expired:${assignment.id}`,
        });
        await notify(tx, {
          userId: row.contributorId,
          type: "review_assignment_expired",
          text: `The reviewer assignment for ${ctx.title} expired; it is back in the review queue.`,
          href: ctx.contributorHref,
          dedupeKey: `assignment_expired_contributor:${assignment.id}`,
        });
        return true;
      });
      if (did) expired += 1;
    } catch {
      // A concurrent transition won; the next sweep reconciles.
    }
  }
  return expired;
}

// ---------------------------------------------------------------------------
// Queue listing / summary / analytics
// ---------------------------------------------------------------------------

export interface QueueFilters {
  q?: string;
  domain?: ReviewDomain;
  status?: string;
  assigned?: "me" | "unassigned" | "others";
  resubmission?: boolean;
  overdue?: boolean;
  sort?: "oldest" | "newest" | "due" | "title";
  page: number;
  limit: number;
}

function serializeQueueItem(row: RequestRow, actor: Actor, expertise: string[]) {
  const adapter = adapterFor(row.submission as SubjectRow);
  const ctx = adapter.context(row.submission as SubjectRow);
  const assignment = activeAssignment(row);
  const matched = ctx.tech.filter((t) =>
    expertise.some((e) => e.toLowerCase() === t.toLowerCase()),
  );
  const now = Date.now();
  return {
    id: row.id,
    reviewRequestId: row.id,
    submissionId: row.submissionId,
    revisionId: row.revisionId,
    revisionN: row.revisionN,
    version: `v${row.revisionN}`,
    domain: row.domain,
    title: ctx.title,
    kind: ctx.kind,
    level: ctx.level,
    tech: ctx.tech,
    contributor: { id: row.contributor.id, name: row.contributor.name },
    developer: row.contributor.name,
    status: row.status,
    outcome: row.outcome,
    submissionStatus: row.submission.status,
    resubmission: row.revisionN > 1,
    waitingSince: row.createdAt.toISOString(),
    dueAt: row.dueAt.toISOString(),
    overdue:
      row.dueAt.getTime() < now &&
      !["DECIDED", "CANCELLED", "EXPIRED"].includes(row.status),
    assignment: assignment
      ? {
          id: assignment.id,
          reviewerId: assignment.reviewerId,
          reviewerName: assignment.reviewer.name,
          status: assignment.status,
          source: assignment.source,
          assignedAt: assignment.assignedAt.toISOString(),
          expiresAt: assignment.expiresAt.toISOString(),
          mine: assignment.reviewerId === actor.id,
        }
      : null,
    reviewerName: assignment?.reviewer.name ?? null,
    expertiseMatch:
      expertise.length > 0
        ? {
            matched,
            score:
              ctx.tech.length === 0
                ? 0
                : Math.round((matched.length / ctx.tech.length) * 100),
          }
        : null,
    evidenceId: row.evidence?.id ?? row.submission.evidence?.id ?? null,
    decidedAt: row.decidedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    requestVersion: row.version,
  };
}

function queueWhere(
  actor: Actor,
  scope: "queue" | "assigned" | "completed",
  filters: QueueFilters,
): Prisma.ReviewRequestWhereInput {
  const where: Prisma.ReviewRequestWhereInput = {};
  if (scope === "queue") {
    where.status = filters.status
      ? (filters.status as RequestStatus)
      : { in: ["PENDING", "ASSIGNED", "IN_REVIEW"] };
  } else if (scope === "assigned") {
    where.status = { in: ["ASSIGNED", "IN_REVIEW"] };
    where.assignments = { some: { reviewerId: actor.id, status: "ACTIVE" } };
  } else {
    where.status = "DECIDED";
    if (filters.assigned !== "others") {
      where.decision = { decidedById: actor.id };
    }
  }
  if (filters.domain) where.domain = filters.domain;
  if (scope === "queue" && filters.assigned === "me") {
    where.assignments = { some: { reviewerId: actor.id, status: "ACTIVE" } };
  }
  if (scope === "queue" && filters.assigned === "unassigned") {
    where.assignments = { none: { status: "ACTIVE" } };
  }
  if (scope === "queue" && filters.assigned === "others") {
    where.assignments = {
      some: { status: "ACTIVE", reviewerId: { not: actor.id } },
    };
  }
  if (filters.resubmission !== undefined) {
    where.revisionN = filters.resubmission ? { gt: 1 } : 1;
  }
  if (filters.overdue) {
    where.dueAt = { lt: new Date() };
    where.status = { in: ["PENDING", "ASSIGNED", "IN_REVIEW"] };
  }
  if (filters.q) {
    const q = filters.q;
    where.OR = [
      { submissionId: { contains: q, mode: "insensitive" } },
      { contributor: { name: { contains: q, mode: "insensitive" } } },
      {
        submission: {
          task: { title: { contains: q, mode: "insensitive" } },
        },
      },
      {
        submission: {
          projectEnrollment: {
            project: { title: { contains: q, mode: "insensitive" } },
          },
        },
      },
    ];
  }
  return where;
}

export async function listReviews(
  actor: Actor,
  scope: "queue" | "assigned" | "completed",
  filters: QueueFilters,
) {
  assertReviewer(actor);
  await expireStaleAssignments();
  const where = queueWhere(actor, scope, filters);
  const profile = await getOrCreateProfile(db, actor.id);
  const orderBy: Prisma.ReviewRequestOrderByWithRelationInput =
    filters.sort === "newest"
      ? { createdAt: "desc" }
      : filters.sort === "due"
        ? { dueAt: "asc" }
        : { createdAt: "asc" };
  const total = await db.reviewRequest.count({ where });
  let rows: RequestRow[];
  if (filters.sort === "title") {
    // Title lives on two subject tables; sort a capped candidate set in
    // memory (same documented cap pattern as B02 recommendations).
    const capped = (await db.reviewRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { createdAt: "asc" },
      take: 500,
    })) as RequestRow[];
    capped.sort((a, b) =>
      adapterFor(a.submission as SubjectRow)
        .context(a.submission as SubjectRow)
        .title.localeCompare(
          adapterFor(b.submission as SubjectRow).context(
            b.submission as SubjectRow,
          ).title,
        ),
    );
    rows = capped.slice(
      (filters.page - 1) * filters.limit,
      filters.page * filters.limit,
    );
  } else {
    rows = (await db.reviewRequest.findMany({
      where,
      include: requestInclude,
      orderBy,
      take: filters.limit,
      skip: (filters.page - 1) * filters.limit,
    })) as RequestRow[];
  }
  return {
    items: rows.map((r) => serializeQueueItem(r, actor, profile.expertise)),
    meta: {
      total,
      page: filters.page,
      limit: filters.limit,
      offset: (filters.page - 1) * filters.limit,
      hasMore: filters.page * filters.limit < total,
    },
  };
}

export async function queueSummary(actor: Actor) {
  assertReviewer(actor);
  await expireStaleAssignments();
  const open = { status: { in: ["PENDING", "ASSIGNED", "IN_REVIEW"] } };
  const [
    pending,
    unassigned,
    assignedToMe,
    inReview,
    resubmissions,
    completedMine,
    overdue,
    workload,
  ] = await Promise.all([
    db.reviewRequest.count({ where: open }),
    db.reviewRequest.count({
      where: { status: "PENDING", assignments: { none: { status: "ACTIVE" } } },
    }),
    db.reviewRequest.count({
      where: {
        status: { in: ["ASSIGNED", "IN_REVIEW"] },
        assignments: { some: { reviewerId: actor.id, status: "ACTIVE" } },
      },
    }),
    db.reviewRequest.count({
      where: {
        status: "IN_REVIEW",
        assignments: { some: { reviewerId: actor.id, status: "ACTIVE" } },
      },
    }),
    db.reviewRequest.count({ where: { ...open, revisionN: { gt: 1 } } }),
    db.reviewRequest.count({
      where: { status: "DECIDED", decision: { decidedById: actor.id } },
    }),
    db.reviewRequest.count({ where: { ...open, dueAt: { lt: new Date() } } }),
    workloadFor(db, actor.id),
  ]);
  return {
    counts: {
      pending,
      unassigned,
      assignedToMe,
      inReview,
      resubmissions,
      completed: completedMine,
      overdue,
    },
    workload,
  };
}

export async function reviewerAnalytics(actor: Actor) {
  assertReviewer(actor);
  await expireStaleAssignments();
  const [workload, assignedTotal, completed, outcomes, turnaround, weekly] =
    await Promise.all([
      workloadFor(db, actor.id),
      db.reviewAssignment.count({ where: { reviewerId: actor.id } }),
      db.reviewDecision.count({ where: { decidedById: actor.id } }),
      db.reviewDecision.groupBy({
        by: ["outcome"],
        where: { decidedById: actor.id },
        _count: { _all: true },
      }),
      db.$queryRaw<{ avg_hours: number | null; samples: bigint }[]>`
        SELECT AVG(EXTRACT(EPOCH FROM (d."decidedAt" - a."assignedAt")) / 3600)::float AS avg_hours,
               COUNT(*)::bigint AS samples
        FROM "ReviewDecision" d
        JOIN "Review" r ON r.id = d."reviewId"
        JOIN "ReviewAssignment" a ON a.id = r."assignmentId"
        WHERE d."decidedById" = ${actor.id}`,
      db.$queryRaw<{ day: Date; count: bigint }[]>`
        SELECT DATE_TRUNC('day', "decidedAt") AS day, COUNT(*)::bigint AS count
        FROM "ReviewDecision"
        WHERE "decidedById" = ${actor.id}
          AND "decidedAt" >= NOW() - INTERVAL '7 days'
        GROUP BY 1 ORDER BY 1`,
    ]);
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [completedThisMonth, pendingMine, inProgressMine] = await Promise.all([
    db.reviewDecision.count({
      where: { decidedById: actor.id, decidedAt: { gte: monthStart } },
    }),
    db.reviewRequest.count({
      where: {
        status: "ASSIGNED",
        assignments: { some: { reviewerId: actor.id, status: "ACTIVE" } },
      },
    }),
    db.reviewRequest.count({
      where: {
        status: "IN_REVIEW",
        assignments: { some: { reviewerId: actor.id, status: "ACTIVE" } },
      },
    }),
  ]);
  const byDay = new Map(
    weekly.map((w) => [new Date(w.day).toISOString().slice(0, 10), Number(w.count)]),
  );
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    return { date: key, completed: byDay.get(key) ?? 0 };
  });
  const avgHours = turnaround[0]?.avg_hours ?? null;
  return {
    workload,
    assignedTotal,
    pending: pendingMine,
    inProgress: inProgressMine,
    completed,
    completedThisMonth,
    outcomes: Object.fromEntries(
      outcomes.map((o) => [o.outcome, o._count._all]),
    ),
    turnaround: {
      avgHours: avgHours === null ? null : Math.round(avgHours * 10) / 10,
      samples: Number(turnaround[0]?.samples ?? 0),
      note:
        avgHours === null
          ? "No completed reviews yet — turnaround is measured from real assignment to decision."
          : "Measured from assignment to decision on your completed reviews.",
    },
    last7Days,
    note: "Own workload/outcomes only. No acceptance-rate leaderboard or invented quality score.",
  };
}

export async function myReviewActivity(
  actor: Actor,
  page: number,
  limit: number,
) {
  assertReviewer(actor);
  const where = { actorId: actor.id };
  const [rows, total] = await Promise.all([
    db.reviewActivity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
      include: {
        reviewRequest: {
          select: {
            id: true,
            submissionId: true,
            domain: true,
            revisionN: true,
            status: true,
            outcome: true,
          },
        },
      },
    }),
    db.reviewActivity.count({ where }),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      type: r.type,
      createdAt: r.createdAt.toISOString(),
      reviewRequestId: r.reviewRequestId,
      submissionId: r.reviewRequest.submissionId,
      domain: r.reviewRequest.domain,
      revisionN: r.reviewRequest.revisionN,
      status: r.reviewRequest.status,
      outcome: r.reviewRequest.outcome,
      metadata: r.metadata,
    })),
    meta: { total, page, limit, hasMore: page * limit < total },
  };
}

// ---------------------------------------------------------------------------
// Assignment transitions (claim / assign / start / release / reassign)
// ---------------------------------------------------------------------------

async function createAssignment(
  tx: DbLike,
  row: RequestRow,
  reviewerId: string,
  assignedById: string,
  source: "SELF_CLAIM" | "MANUAL" | "REASSIGN",
  reason?: string,
) {
  const now = new Date();
  const assignment = await tx.reviewAssignment.create({
    data: {
      reviewRequestId: row.id,
      reviewerId,
      assignedById,
      source,
      status: "ACTIVE",
      reason: reason ? sanitizeString(reason).slice(0, 500) : null,
      expiresAt: new Date(now.getTime() + ASSIGNMENT_EXPIRY_HOURS * 3_600_000),
    },
  });
  const review = await tx.review.create({
    data: { reviewRequestId: row.id, assignmentId: assignment.id, reviewerId },
  });
  await tx.reviewRequest.update({
    where: { id: row.id },
    data: { status: "ASSIGNED", version: { increment: 1 } },
  });
  return { assignment, review };
}

function ctxOf(row: RequestRow) {
  return adapterFor(row.submission as SubjectRow).context(
    row.submission as SubjectRow,
  );
}

export async function claimReview(actor: Actor, idOrSubmission: string) {
  assertReviewer(actor);
  await expireStaleAssignments();
  const requestId = await resolveRequestId(idOrSubmission);
  try {
    return await db.$transaction(async (tx) => {
      await lockRequest(tx, requestId);
      const row = await loadRequest(tx, requestId);
      if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
      const active = activeAssignment(row);
      if (active?.reviewerId === actor.id) {
        return { item: serializeQueueItem(row, actor, []), alreadyClaimed: true };
      }
      if (row.status === "DECIDED") {
        throw new ConflictError("ALREADY_DECIDED", "This review is already decided.", {
          outcome: row.outcome,
        });
      }
      if (row.status !== "PENDING" || active) {
        throw new ConflictError(
          "ALREADY_ASSIGNED",
          "This review is already assigned to another reviewer.",
          { reviewerName: active?.reviewer.name ?? null },
        );
      }
      await assertCurrentRevision(tx, row);
      await assertEligibleReviewer(tx, actor.id, row);
      const { assignment } = await createAssignment(
        tx, row, actor.id, actor.id, "SELF_CLAIM",
      );
      const ctx = ctxOf(row);
      await recordReviewActivity(tx, {
        reviewRequestId: row.id,
        actorId: actor.id,
        type: "CLAIMED",
        dedupeKey: `claimed:${assignment.id}`,
      });
      await notify(tx, {
        userId: row.contributorId,
        type: "review_claimed",
        text: `${actor.name} claimed the review of ${ctx.title}.`,
        href: ctx.contributorHref,
        dedupeKey: `review_claimed:${assignment.id}`,
      });
      const fresh = await loadRequest(tx, requestId);
      return { item: serializeQueueItem(fresh!, actor, []), alreadyClaimed: false };
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError(
        "ALREADY_ASSIGNED",
        "This review was just claimed by another reviewer.",
      );
    }
    throw err;
  }
}

export async function assignReview(
  actor: Actor,
  idOrSubmission: string,
  reviewerId: string,
  reason?: string,
) {
  assertReviewer(actor);
  if (reviewerId !== actor.id && !isAdmin(actor)) {
    throw new ForbiddenError(
      "ADMIN_ONLY",
      "Only an admin can assign a review to another reviewer.",
    );
  }
  if (reviewerId === actor.id) return claimReview(actor, idOrSubmission);
  await expireStaleAssignments();
  const requestId = await resolveRequestId(idOrSubmission);
  try {
    return await db.$transaction(async (tx) => {
      await lockRequest(tx, requestId);
      const row = await loadRequest(tx, requestId);
      if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
      if (row.status !== "PENDING" || activeAssignment(row)) {
        throw new ConflictError(
          "ALREADY_ASSIGNED",
          "This review is not waiting unassigned.",
          { status: row.status },
        );
      }
      await assertCurrentRevision(tx, row);
      const { user } = await assertEligibleReviewer(tx, reviewerId, row);
      const { assignment } = await createAssignment(
        tx, row, reviewerId, actor.id, "MANUAL", reason,
      );
      const ctx = ctxOf(row);
      await recordReviewActivity(tx, {
        reviewRequestId: row.id,
        actorId: actor.id,
        type: "ASSIGNED",
        dedupeKey: `assigned:${assignment.id}`,
        metadata: { reviewerId },
      });
      await notify(tx, {
        userId: reviewerId,
        type: "review_assigned",
        text: `You were assigned to review ${ctx.title} (revision ${row.revisionN}).`,
        href: "/reviews",
        dedupeKey: `review_assigned:${assignment.id}`,
      });
      await notify(tx, {
        userId: row.contributorId,
        type: "review_assigned",
        text: `${user.name} was assigned to review ${ctx.title}.`,
        href: ctx.contributorHref,
        dedupeKey: `review_assigned_contributor:${assignment.id}`,
      });
      const fresh = await loadRequest(tx, requestId);
      return { item: serializeQueueItem(fresh!, actor, []) };
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError("ALREADY_ASSIGNED", "This review is already assigned.");
    }
    throw err;
  }
}

async function resolveAssignment(assignmentOrRequestId: string) {
  const byAssignment = await db.reviewAssignment.findUnique({
    where: { id: assignmentOrRequestId },
    select: { id: true, reviewRequestId: true },
  });
  if (byAssignment) return byAssignment;
  const requestId = await resolveRequestId(assignmentOrRequestId);
  const active = await db.reviewAssignment.findFirst({
    where: { reviewRequestId: requestId, status: "ACTIVE" },
    select: { id: true, reviewRequestId: true },
  });
  if (!active) {
    throw new ConflictError("NOT_ASSIGNED", "This review has no active assignment.");
  }
  return active;
}

export async function startAssignment(actor: Actor, assignmentId: string) {
  assertReviewer(actor);
  const ref = await resolveAssignment(assignmentId);
  return db.$transaction(async (tx) => {
    await lockRequest(tx, ref.reviewRequestId);
    const row = await loadRequest(tx, ref.reviewRequestId);
    if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
    const active = activeAssignment(row);
    if (!active || active.id !== ref.id) {
      throw new ConflictError("NOT_ASSIGNED", "This assignment is no longer active.");
    }
    if (active.reviewerId !== actor.id) {
      throw new ForbiddenError("NOT_ASSIGNEE", "Only the assigned reviewer can start this review.");
    }
    if (row.status === "IN_REVIEW") {
      return { item: serializeQueueItem(row, actor, []), alreadyStarted: true };
    }
    if (row.status !== "ASSIGNED") {
      throw new ConflictError("INVALID_STATE", "Review cannot be started now.", {
        status: row.status,
      });
    }
    await assertCurrentRevision(tx, row);
    const now = new Date();
    await tx.reviewAssignment.update({
      where: { id: active.id },
      data: { startedAt: active.startedAt ?? now },
    });
    await tx.reviewRequest.update({
      where: { id: row.id },
      data: { status: "IN_REVIEW", version: { increment: 1 } },
    });
    await tx.submission.update({
      where: { id: row.submissionId },
      data: { status: "under-review", reviewerId: actor.id },
    });
    await recordReviewActivity(tx, {
      reviewRequestId: row.id,
      actorId: actor.id,
      type: "STARTED",
      dedupeKey: `started:${active.id}`,
    });
    const fresh = await loadRequest(tx, row.id);
    return { item: serializeQueueItem(fresh!, actor, []), alreadyStarted: false };
  });
}

export async function releaseAssignment(
  actor: Actor,
  assignmentOrRequestId: string,
  reason?: string,
  kind: "RELEASED" | "CONFLICT" = "RELEASED",
) {
  assertReviewer(actor);
  const ref = await resolveAssignment(assignmentOrRequestId);
  return db.$transaction(async (tx) => {
    await lockRequest(tx, ref.reviewRequestId);
    const row = await loadRequest(tx, ref.reviewRequestId);
    if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
    const active = activeAssignment(row);
    if (!active || active.id !== ref.id) {
      throw new ConflictError("NOT_ASSIGNED", "This assignment is no longer active.");
    }
    if (active.reviewerId !== actor.id && !isAdmin(actor)) {
      throw new ForbiddenError("NOT_ASSIGNEE", "Only the assigned reviewer (or an admin) can release this review.");
    }
    if (row.status === "DECIDED") {
      throw new ConflictError("ALREADY_DECIDED", "A completed review cannot be released.");
    }
    const now = new Date();
    await tx.reviewAssignment.update({
      where: { id: active.id },
      data: {
        status: "RELEASED",
        endedAt: now,
        reason: reason ? sanitizeString(reason).slice(0, 500) : active.reason,
      },
    });
    await tx.review.updateMany({
      where: { assignmentId: active.id, status: "DRAFT" },
      data: { status: "SUPERSEDED" },
    });
    await tx.reviewRequest.update({
      where: { id: row.id },
      data: { status: "PENDING", version: { increment: 1 } },
    });
    await tx.submission.update({
      where: { id: row.submissionId },
      data: { status: "submitted" },
    });
    const ctx = ctxOf(row);
    await recordReviewActivity(tx, {
      reviewRequestId: row.id,
      actorId: actor.id,
      type: kind === "CONFLICT" ? "CONFLICT_REPORTED" : "RELEASED",
      dedupeKey: `released:${active.id}`,
      metadata: reason ? { reason: sanitizeString(reason).slice(0, 500) } : undefined,
    });
    await notify(tx, {
      userId: row.contributorId,
      type: "review_released",
      text: `The review of ${ctx.title} returned to the queue for another reviewer.`,
      href: ctx.contributorHref,
      dedupeKey: `review_released:${active.id}`,
    });
    if (active.reviewerId !== actor.id) {
      await notify(tx, {
        userId: active.reviewerId,
        type: "review_released",
        text: `Your review assignment for ${ctx.title} was released by an admin.`,
        href: "/reviews",
        dedupeKey: `review_released_reviewer:${active.id}`,
      });
    }
    const fresh = await loadRequest(tx, row.id);
    return { item: serializeQueueItem(fresh!, actor, []) };
  });
}

export async function reassignReview(
  actor: Actor,
  assignmentOrRequestId: string,
  newReviewerId: string,
  reason?: string,
) {
  assertReviewer(actor);
  const ref = await resolveAssignment(assignmentOrRequestId);
  try {
    return await db.$transaction(async (tx) => {
      await lockRequest(tx, ref.reviewRequestId);
      const row = await loadRequest(tx, ref.reviewRequestId);
      if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
      const active = activeAssignment(row);
      if (!active || active.id !== ref.id) {
        throw new ConflictError("NOT_ASSIGNED", "This assignment is no longer active.");
      }
      if (active.reviewerId !== actor.id && !isAdmin(actor)) {
        throw new ForbiddenError("NOT_ASSIGNEE", "Only the assigned reviewer (or an admin) can reassign this review.");
      }
      if (row.status === "DECIDED") {
        throw new ConflictError("ALREADY_DECIDED", "A completed review cannot be reassigned.");
      }
      if (newReviewerId === active.reviewerId) {
        throw new ValidationError("SAME_REVIEWER", "The new reviewer is already assigned.");
      }
      await assertCurrentRevision(tx, row);
      const { user } = await assertEligibleReviewer(tx, newReviewerId, row);
      const now = new Date();
      await tx.reviewAssignment.update({
        where: { id: active.id },
        data: {
          status: "REASSIGNED",
          endedAt: now,
          reason: reason ? sanitizeString(reason).slice(0, 500) : active.reason,
        },
      });
      await tx.review.updateMany({
        where: { assignmentId: active.id, status: "DRAFT" },
        data: { status: "SUPERSEDED" },
      });
      const { assignment } = await createAssignment(
        tx, row, newReviewerId, actor.id, "REASSIGN", reason,
      );
      const ctx = ctxOf(row);
      await recordReviewActivity(tx, {
        reviewRequestId: row.id,
        actorId: actor.id,
        type: "REASSIGNED",
        dedupeKey: `reassigned:${assignment.id}`,
        metadata: { fromReviewerId: active.reviewerId, toReviewerId: newReviewerId },
      });
      await notify(tx, {
        userId: newReviewerId,
        type: "review_assigned",
        text: `You were assigned to review ${ctx.title} (revision ${row.revisionN}).`,
        href: "/reviews",
        dedupeKey: `review_assigned:${assignment.id}`,
      });
      await notify(tx, {
        userId: active.reviewerId,
        type: "review_reassigned",
        text: `Your review of ${ctx.title} was reassigned to ${user.name}.`,
        href: "/reviews",
        dedupeKey: `review_reassigned_from:${assignment.id}`,
      });
      await notify(tx, {
        userId: row.contributorId,
        type: "review_reassigned",
        text: `${user.name} is now reviewing ${ctx.title}.`,
        href: ctx.contributorHref,
        dedupeKey: `review_reassigned_contributor:${assignment.id}`,
      });
      const fresh = await loadRequest(tx, row.id);
      return { item: serializeQueueItem(fresh!, actor, []) };
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError("ALREADY_ASSIGNED", "Reassignment conflicted with another assignment; refresh and retry.");
    }
    throw err;
  }
}

export async function cancelReviewRequest(
  actor: Actor,
  idOrSubmission: string,
  reason?: string,
) {
  const requestId = await resolveRequestId(idOrSubmission);
  return db.$transaction(async (tx) => {
    await lockRequest(tx, requestId);
    const row = await loadRequest(tx, requestId);
    if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
    if (actor.id !== row.contributorId && !isAdmin(actor)) {
      throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
    }
    if (row.status === "DECIDED") {
      throw new ConflictError("ALREADY_DECIDED", "A decided review cannot be cancelled.");
    }
    if (row.status === "CANCELLED" || row.status === "EXPIRED") {
      return { item: serializeQueueItem(row, actor, []), alreadyCancelled: true };
    }
    const now = new Date();
    const active = activeAssignment(row);
    if (active) {
      await tx.reviewAssignment.update({
        where: { id: active.id },
        data: { status: "CANCELLED", endedAt: now },
      });
      await tx.review.updateMany({
        where: { assignmentId: active.id, status: "DRAFT" },
        data: { status: "SUPERSEDED" },
      });
    }
    await tx.reviewRequest.update({
      where: { id: row.id },
      data: {
        status: "CANCELLED",
        cancelledAt: now,
        cancelReason: reason ? sanitizeString(reason).slice(0, 500) : null,
        version: { increment: 1 },
      },
    });
    // Legacy mirror: changes-requested unlocks a fresh revision cycle.
    await tx.submission.update({
      where: { id: row.submissionId },
      data: { status: submissionStatusFor("CANCELLED") },
    });
    const ctx = ctxOf(row);
    await recordReviewActivity(tx, {
      reviewRequestId: row.id,
      actorId: actor.id,
      type: "CANCELLED",
      dedupeKey: `cancelled:${row.id}`,
    });
    if (active) {
      await notify(tx, {
        userId: active.reviewerId,
        type: "review_cancelled",
        text: `The review request for ${ctx.title} was cancelled.`,
        href: "/reviews",
        dedupeKey: `review_cancelled:${row.id}`,
      });
    }
    const fresh = await loadRequest(tx, row.id);
    return { item: serializeQueueItem(fresh!, actor, []), alreadyCancelled: false };
  });
}

/** Admin-only: expire an unclaimed request past its due time. */
export async function expireReviewRequest(actor: Actor, idOrSubmission: string) {
  if (!isAdmin(actor)) {
    throw new ForbiddenError("ADMIN_ONLY", "Only an admin can expire a review request.");
  }
  const requestId = await resolveRequestId(idOrSubmission);
  return db.$transaction(async (tx) => {
    await lockRequest(tx, requestId);
    const row = await loadRequest(tx, requestId);
    if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
    if (row.status !== "PENDING") {
      throw new ConflictError("INVALID_STATE", "Only an unclaimed pending request can expire.", {
        status: row.status,
      });
    }
    if (row.dueAt > new Date()) {
      throw new ConflictError("NOT_DUE", "This review request is not past its due time yet.");
    }
    await tx.reviewRequest.update({
      where: { id: row.id },
      data: { status: "EXPIRED", version: { increment: 1 } },
    });
    await tx.submission.update({
      where: { id: row.submissionId },
      data: { status: submissionStatusFor("EXPIRED") },
    });
    const ctx = ctxOf(row);
    await recordReviewActivity(tx, {
      reviewRequestId: row.id,
      actorId: actor.id,
      type: "EXPIRED",
      dedupeKey: `expired:${row.id}`,
    });
    await notify(tx, {
      userId: row.contributorId,
      type: "review_expired",
      text: `The review request for ${ctx.title} expired unclaimed. You can submit a new revision to re-enter the queue.`,
      href: ctx.contributorHref,
      dedupeKey: `review_expired:${row.id}`,
    });
    const fresh = await loadRequest(tx, row.id);
    return { item: serializeQueueItem(fresh!, actor, []) };
  });
}

// ---------------------------------------------------------------------------
// Detail / P11 workspace / drafts / feedback / history
// ---------------------------------------------------------------------------

async function serializeDetail(actor: Actor, row: RequestRow) {
  const ctx = ctxOf(row);
  const active = activeAssignment(row);
  const myReview =
    row.reviews.find(
      (r) => r.reviewerId === actor.id && r.status === "DRAFT",
    ) ?? null;
  const finalized =
    row.reviews.find((r) => r.status === "FINALIZED") ?? null;
  const visibleReview = myReview ?? finalized;
  const feedback = await db.reviewFeedback.findMany({
    where: {
      submissionId: row.submissionId,
      OR: [
        { visibility: "published" },
        // Draft feedback is private to its author until decision publishes it.
        { visibility: "draft", authorId: actor.id },
      ],
    },
    orderBy: { createdAt: "asc" },
    include: { author: { select: { id: true, name: true } } },
  });
  const activities = await db.reviewActivity.findMany({
    where: { reviewRequestId: row.id },
    orderBy: { createdAt: "asc" },
    include: { actor: { select: { id: true, name: true } } },
  });
  const criteria = row.rubricVersion.criteria;
  const resultsByCriterion = new Map(
    (visibleReview?.criterionResults ?? []).map((r) => [r.criterionId, r]),
  );
  const score = computeScore(
    criteria.map((c) => ({
      criterionId: c.id,
      required: c.required,
      weight: c.weight,
      maxScore: c.maxScore,
      score: resultsByCriterion.get(c.id)?.score ?? null,
    })),
  );
  const profile = isReviewer(actor)
    ? await workloadFor(db, actor.id)
    : null;
  return {
    item: {
      ...serializeQueueItem(row, actor, profile?.expertise ?? []),
      subject: ctx,
      submission: {
        id: row.submission.id,
        status: row.submission.status,
        criteria: row.submission.criteria,
        contributorId: row.submission.contributorId,
      },
      revision: row.revision,
      revisions: row.submission.revisions,
      rubric: {
        id: row.rubricVersion.rubric.id,
        domain: row.rubricVersion.rubric.domain,
        title: row.rubricVersion.rubric.title,
        versionId: row.rubricVersion.id,
        version: row.rubricVersion.version,
        passThreshold: row.rubricVersion.passThreshold,
        criteria: criteria.map((c) => {
          const result = resultsByCriterion.get(c.id);
          return {
            id: c.id,
            key: c.key,
            title: c.title,
            description: c.description,
            required: c.required,
            weight: c.weight,
            maxScore: c.maxScore,
            feedbackRequired: c.feedbackRequired,
            position: c.position,
            result: result
              ? {
                  id: result.id,
                  score: result.score,
                  passed: result.passed,
                  feedback: result.feedback,
                }
              : null,
          };
        }),
      },
      score,
      review: visibleReview
        ? {
            id: visibleReview.id,
            status: visibleReview.status,
            reviewerId: visibleReview.reviewerId,
            summary: visibleReview.summary,
            outcome: visibleReview.outcome,
            totalScore: visibleReview.totalScore,
            finalizedAt: visibleReview.finalizedAt?.toISOString() ?? null,
            version: visibleReview.version,
            mine: visibleReview.reviewerId === actor.id,
          }
        : null,
      assignments: row.assignments.map((a) => ({
        id: a.id,
        reviewerId: a.reviewerId,
        reviewerName: a.reviewer.name,
        source: a.source,
        status: a.status,
        assignedAt: a.assignedAt.toISOString(),
        startedAt: a.startedAt?.toISOString() ?? null,
        expiresAt: a.expiresAt.toISOString(),
        endedAt: a.endedAt?.toISOString() ?? null,
      })),
      decision: row.decision
        ? {
            id: row.decision.id,
            outcome: row.decision.outcome,
            reason: row.decision.reason,
            totalScore: row.decision.totalScore,
            criteriaPassed: row.decision.criteriaPassed,
            criteriaTotal: row.decision.criteriaTotal,
            decidedById: row.decision.decidedById,
            decidedAt: row.decision.decidedAt.toISOString(),
          }
        : null,
      feedback: feedback.map((f) => ({
        id: f.id,
        authorId: f.authorId,
        authorName: f.author.name,
        category: f.category,
        text: f.text,
        response: f.response,
        resolved: f.resolved,
        visibility: f.visibility,
        revisionN: f.revisionN,
        reviewRequestId: f.reviewRequestId,
        criterionResultId: f.criterionResultId,
        createdAt: f.createdAt.toISOString(),
      })),
      history: activities.map((a) => ({
        id: a.id,
        type: a.type,
        actorId: a.actorId,
        actorName: a.actor?.name ?? null,
        metadata: a.metadata,
        createdAt: a.createdAt.toISOString(),
      })),
      eligibility: {
        isContributor: actor.id === row.contributorId,
        isReviewer: isReviewer(actor),
        assignedToMe: active?.reviewerId === actor.id,
        canClaim:
          isReviewer(actor) &&
          actor.id !== row.contributorId &&
          row.status === "PENDING" &&
          !active &&
          Boolean(profile?.canClaim),
        canDecide:
          active?.reviewerId === actor.id &&
          ["ASSIGNED", "IN_REVIEW"].includes(row.status),
      },
      workload: profile,
    },
  };
}

export async function getReviewDetail(actor: Actor, idOrSubmission: string) {
  await expireStaleAssignments();
  const requestId = await resolveRequestId(idOrSubmission);
  const row = await loadRequest(db, requestId);
  if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
  assertCanView(actor, row);
  return serializeDetail(actor, row);
}

export async function getReviewHistory(actor: Actor, idOrSubmission: string) {
  const detail = await getReviewDetail(actor, idOrSubmission);
  // Full cycle history for the submission (all revisions), oldest first.
  const cycles = await db.reviewRequest.findMany({
    where: { submissionId: detail.item.submissionId },
    orderBy: { revisionN: "asc" },
    include: {
      decision: true,
      assignments: {
        orderBy: { assignedAt: "asc" },
        include: { reviewer: { select: { id: true, name: true } } },
      },
      activities: { orderBy: { createdAt: "asc" } },
    },
  });
  return {
    item: detail.item,
    cycles: cycles.map((c) => ({
      reviewRequestId: c.id,
      revisionN: c.revisionN,
      status: c.status,
      outcome: c.outcome,
      createdAt: c.createdAt.toISOString(),
      decidedAt: c.decidedAt?.toISOString() ?? null,
      decision: c.decision
        ? {
            outcome: c.decision.outcome,
            totalScore: c.decision.totalScore,
            criteriaPassed: c.decision.criteriaPassed,
            criteriaTotal: c.decision.criteriaTotal,
            decidedAt: c.decision.decidedAt.toISOString(),
          }
        : null,
      assignments: c.assignments.map((a) => ({
        id: a.id,
        reviewerName: a.reviewer.name,
        status: a.status,
        source: a.source,
        assignedAt: a.assignedAt.toISOString(),
        endedAt: a.endedAt?.toISOString() ?? null,
      })),
      activities: c.activities.map((a) => ({
        type: a.type,
        createdAt: a.createdAt.toISOString(),
      })),
    })),
  };
}

/** Revision comparison data (P10/P11): two immutable revisions side by side. */
export async function compareRevisions(
  actor: Actor,
  idOrSubmission: string,
  fromN?: number,
  toN?: number,
) {
  const detail = await getReviewDetail(actor, idOrSubmission);
  const revisions = detail.item.revisions;
  const to = revisions.find((r) => r.n === (toN ?? detail.item.revisionN));
  const from =
    revisions.find((r) => r.n === (fromN ?? (to ? to.n - 1 : 0))) ?? null;
  if (!to) throw new NotFoundError("REVISION_NOT_FOUND", "Revision not found.");
  const fields = [
    "prUrl",
    "repositoryUrl",
    "deploymentUrl",
    "readmeUrl",
    "summary",
    "artifacts",
    "acSelf",
  ] as const;
  return {
    submissionId: detail.item.submissionId,
    from,
    to,
    changes: fields
      .filter((f) => (from?.[f] ?? null) !== to[f])
      .map((f) => ({ field: f, from: from?.[f] ?? null, to: to[f] })),
    note: "Revision metadata comparison only — repository contents are never fetched or executed.",
  };
}

async function myDraftOrThrow(
  tx: DbLike,
  actor: Actor,
  requestId: string,
) {
  await lockRequest(tx, requestId);
  const row = await loadRequest(tx, requestId);
  if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
  if (row.status === "DECIDED") {
    throw new ConflictError("ALREADY_DECIDED", "A finalized review is immutable.", {
      outcome: row.outcome,
    });
  }
  const active = activeAssignment(row);
  if (!active || active.reviewerId !== actor.id) {
    throw new ForbiddenError(
      "NOT_ASSIGNEE",
      "Only the assigned reviewer can edit this review draft.",
    );
  }
  let review = row.reviews.find(
    (r) => r.assignmentId === active.id && r.status === "DRAFT",
  );
  if (!review) {
    review = await tx.review.create({
      data: {
        reviewRequestId: row.id,
        assignmentId: active.id,
        reviewerId: actor.id,
      },
      include: { criterionResults: true },
    });
  }
  return { row, active, review };
}

export async function patchDraft(
  actor: Actor,
  idOrSubmission: string,
  input: { summary?: string; expectedVersion?: number },
) {
  assertReviewer(actor);
  const requestId = await resolveRequestId(idOrSubmission);
  return db.$transaction(async (tx) => {
    const { row, review } = await myDraftOrThrow(tx, actor, requestId);
    if (
      input.expectedVersion !== undefined &&
      input.expectedVersion !== review.version
    ) {
      throw new ConflictError(
        "DRAFT_CONFLICT",
        "This draft changed in another session; refresh before saving.",
        { currentVersion: review.version },
      );
    }
    const updated = await tx.review.updateMany({
      where: { id: review.id, status: "DRAFT", version: review.version },
      data: {
        ...(input.summary !== undefined
          ? { summary: sanitizeString(input.summary).slice(0, 4000) }
          : {}),
        version: { increment: 1 },
      },
    });
    if (updated.count === 0) {
      throw new ConflictError("DRAFT_CONFLICT", "Draft was modified concurrently.");
    }
    // Editing a draft means the review has started.
    if (row.status === "ASSIGNED") {
      await tx.reviewRequest.update({
        where: { id: row.id },
        data: { status: "IN_REVIEW", version: { increment: 1 } },
      });
      await tx.submission.update({
        where: { id: row.submissionId },
        data: { status: "under-review", reviewerId: actor.id },
      });
    }
    const fresh = await tx.review.findUniqueOrThrow({ where: { id: review.id } });
    return {
      item: {
        id: fresh.id,
        status: fresh.status,
        summary: fresh.summary,
        version: fresh.version,
        updatedAt: fresh.updatedAt.toISOString(),
      },
    };
  });
}

export async function putCriterionResult(
  actor: Actor,
  idOrSubmission: string,
  criterionId: string,
  input: { score: number; feedback?: string; expectedVersion?: number },
) {
  assertReviewer(actor);
  const requestId = await resolveRequestId(idOrSubmission);
  return db.$transaction(async (tx) => {
    const { row, review } = await myDraftOrThrow(tx, actor, requestId);
    const criterion = row.rubricVersion.criteria.find(
      (c) => c.id === criterionId || c.key === criterionId,
    );
    if (!criterion) {
      throw new ValidationError(
        "UNKNOWN_CRITERION",
        "Criterion does not belong to this review's rubric version.",
      );
    }
    if (input.score < 0 || input.score > criterion.maxScore) {
      throw new ValidationError(
        "SCORE_OUT_OF_RANGE",
        `Score must be between 0 and ${criterion.maxScore}.`,
      );
    }
    if (
      input.expectedVersion !== undefined &&
      input.expectedVersion !== review.version
    ) {
      throw new ConflictError(
        "DRAFT_CONFLICT",
        "This draft changed in another session; refresh before saving.",
        { currentVersion: review.version },
      );
    }
    const result = await tx.reviewCriterionResult.upsert({
      where: {
        reviewId_criterionId: { reviewId: review.id, criterionId: criterion.id },
      },
      update: {
        score: input.score,
        passed: criterionPassed(input.score, criterion.maxScore),
        feedback:
          input.feedback !== undefined
            ? sanitizeString(input.feedback).slice(0, 2000) || null
            : undefined,
      },
      create: {
        reviewId: review.id,
        criterionId: criterion.id,
        score: input.score,
        passed: criterionPassed(input.score, criterion.maxScore),
        feedback: input.feedback
          ? sanitizeString(input.feedback).slice(0, 2000)
          : null,
      },
    });
    const bumped = await tx.review.updateMany({
      where: { id: review.id, status: "DRAFT", version: review.version },
      data: { version: { increment: 1 } },
    });
    if (bumped.count === 0) {
      throw new ConflictError("DRAFT_CONFLICT", "Draft was modified concurrently.");
    }
    if (row.status === "ASSIGNED") {
      await tx.reviewRequest.update({
        where: { id: row.id },
        data: { status: "IN_REVIEW", version: { increment: 1 } },
      });
      await tx.submission.update({
        where: { id: row.submissionId },
        data: { status: "under-review", reviewerId: actor.id },
      });
    }
    const results = await tx.reviewCriterionResult.findMany({
      where: { reviewId: review.id },
    });
    const byId = new Map(results.map((r) => [r.criterionId, r]));
    const score = computeScore(
      row.rubricVersion.criteria.map((c) => ({
        criterionId: c.id,
        required: c.required,
        weight: c.weight,
        maxScore: c.maxScore,
        score: byId.get(c.id)?.score ?? null,
      })),
    );
    return {
      item: {
        id: result.id,
        criterionId: criterion.id,
        key: criterion.key,
        score: result.score,
        passed: result.passed,
        feedback: result.feedback,
      },
      reviewVersion: review.version + 1,
      score,
    };
  });
}

export async function postDraftFeedback(
  actor: Actor,
  idOrSubmission: string,
  input: { text: string; category?: string; criterionId?: string },
) {
  assertReviewer(actor);
  const requestId = await resolveRequestId(idOrSubmission);
  return db.$transaction(async (tx) => {
    const { row, review } = await myDraftOrThrow(tx, actor, requestId);
    let criterionResultId: string | null = null;
    if (input.criterionId) {
      const criterion = row.rubricVersion.criteria.find(
        (c) => c.id === input.criterionId || c.key === input.criterionId,
      );
      if (!criterion) {
        throw new ValidationError("UNKNOWN_CRITERION", "Unknown criterion.");
      }
      const result = await tx.reviewCriterionResult.findUnique({
        where: {
          reviewId_criterionId: { reviewId: review.id, criterionId: criterion.id },
        },
        select: { id: true },
      });
      criterionResultId = result?.id ?? null;
    }
    const feedback = await tx.reviewFeedback.create({
      data: {
        submissionId: row.submissionId,
        authorId: actor.id,
        category: sanitizeString(input.category ?? "Technical").slice(0, 60),
        text: sanitizeString(input.text.trim()).slice(0, 2000),
        reviewId: review.id,
        reviewRequestId: row.id,
        criterionResultId,
        revisionN: row.revisionN,
        visibility: "draft",
      },
    });
    return {
      item: {
        id: feedback.id,
        text: feedback.text,
        category: feedback.category,
        visibility: feedback.visibility,
        createdAt: feedback.createdAt.toISOString(),
      },
    };
  });
}

export async function respondToFeedback(
  actor: Actor,
  feedbackId: string,
  response: string,
) {
  return db.$transaction(async (tx) => {
    const feedback = await tx.reviewFeedback.findUnique({
      where: { id: feedbackId },
      include: { submission: { select: { id: true, contributorId: true, taskId: true } } },
    });
    if (
      !feedback ||
      feedback.visibility !== "published" ||
      feedback.submission.contributorId !== actor.id
    ) {
      throw new NotFoundError("FEEDBACK_NOT_FOUND", "Feedback not found.");
    }
    const updated = await tx.reviewFeedback.update({
      where: { id: feedback.id },
      data: { response: sanitizeString(response.trim()).slice(0, 2000) },
    });
    await recordActivity(tx, {
      userId: actor.id,
      type: "feedback_responded",
      entityType: "submission",
      entityId: feedback.submission.id,
      title: feedback.submission.taskId ?? feedback.submission.id,
      idempotencyKey: `feedback_responded:${feedback.id}:${updated.updatedAt.getTime()}`,
    });
    return { item: { id: updated.id, response: updated.response } };
  });
}

export async function resolveFeedback(
  actor: Actor,
  feedbackId: string,
  resolved: boolean,
) {
  assertReviewer(actor);
  const feedback = await db.reviewFeedback.findUnique({
    where: { id: feedbackId },
    select: { id: true, authorId: true, visibility: true },
  });
  if (!feedback || feedback.visibility !== "published") {
    throw new NotFoundError("FEEDBACK_NOT_FOUND", "Feedback not found.");
  }
  if (feedback.authorId !== actor.id && !isAdmin(actor)) {
    throw new ForbiddenError("NOT_AUTHOR", "Only the feedback author (or an admin) can resolve it.");
  }
  const updated = await db.reviewFeedback.update({
    where: { id: feedback.id },
    data: { resolved },
  });
  return { item: { id: updated.id, resolved: updated.resolved } };
}

// ---------------------------------------------------------------------------
// Rubrics + preferences (read / own-profile only; admin authoring is later)
// ---------------------------------------------------------------------------

export async function listRubrics(domain?: ReviewDomain) {
  const rubrics = await db.reviewRubric.findMany({
    where: domain ? { domain } : undefined,
    include: {
      versions: {
        where: { status: "published" },
        orderBy: { version: "desc" },
        include: { criteria: { orderBy: { position: "asc" } } },
      },
    },
    orderBy: { domain: "asc" },
  });
  return {
    items: rubrics.map((r) => ({
      id: r.id,
      domain: r.domain,
      title: r.title,
      description: r.description,
      currentVersion: r.versions[0]
        ? {
            id: r.versions[0].id,
            version: r.versions[0].version,
            passThreshold: r.versions[0].passThreshold,
            publishedAt: r.versions[0].publishedAt.toISOString(),
            criteria: r.versions[0].criteria,
          }
        : null,
      versions: r.versions.map((v) => ({
        id: v.id,
        version: v.version,
        passThreshold: v.passThreshold,
        publishedAt: v.publishedAt.toISOString(),
        criteriaCount: v.criteria.length,
      })),
    })),
  };
}

export async function getRubric(idOrDomain: string) {
  const { items } = await listRubrics();
  const found = items.find((r) => r.id === idOrDomain || r.domain === idOrDomain);
  if (!found) throw new NotFoundError("RUBRIC_NOT_FOUND", "Rubric not found.");
  return { item: found };
}

export async function getPreferences(actor: Actor) {
  assertReviewer(actor);
  const workload = await workloadFor(db, actor.id);
  return { item: workload };
}

export async function updatePreferences(
  actor: Actor,
  input: { available?: boolean; capacity?: number; expertise?: string[] },
) {
  assertReviewer(actor);
  await getOrCreateProfile(db, actor.id);
  await db.reviewerProfile.update({
    where: { userId: actor.id },
    data: {
      ...(input.available !== undefined ? { available: input.available } : {}),
      ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
      ...(input.expertise !== undefined
        ? {
            expertise: [
              ...new Set(
                input.expertise.map((e) => sanitizeString(e).trim()).filter(Boolean),
              ),
            ].slice(0, 20),
          }
        : {}),
    },
  });
  return getPreferences(actor);
}

// ---------------------------------------------------------------------------
// Decision (exactly-once, transactional)
// ---------------------------------------------------------------------------

export interface DecisionInput {
  outcome: ReviewOutcome;
  /** Overall feedback / summary / rejection reason. */
  feedback?: string;
  /** Legacy boolean criteria (required criteria in rubric order). */
  criteria?: boolean[];
  criteriaResults?: { criterionId: string; score: number; feedback?: string }[];
  expectedVersion?: number;
}

export async function decideReview(
  actor: Actor,
  idOrSubmission: string,
  input: DecisionInput,
) {
  assertReviewer(actor);
  await expireStaleAssignments();
  const requestId = await resolveRequestId(idOrSubmission);
  const legacy = outcomeToLegacy(input.outcome);
  try {
    return await db.$transaction(async (tx) => {
      await lockRequest(tx, requestId);
      let row = await loadRequest(tx, requestId);
      if (!row) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
      if (row.contributorId === actor.id) {
        throw new ForbiddenError(
          "SELF_REVIEW_FORBIDDEN",
          "You cannot review your own submission.",
        );
      }
      if (row.status === "DECIDED") {
        if (row.outcome === "ACCEPTED") {
          throw new ConflictError("ALREADY_ACCEPTED", "Already accepted.", {
            evidenceId: row.evidence?.id ?? row.submission.evidence?.id,
          });
        }
        throw new ConflictError("ALREADY_DECIDED", "This review is already decided.", {
          outcome: row.outcome,
        });
      }
      if (row.status === "CANCELLED" || row.status === "EXPIRED") {
        throw new ConflictError("INVALID_STATE", "This review cycle is closed.", {
          status: row.status,
        });
      }
      await assertCurrentRevision(tx, row);

      let active = activeAssignment(row);
      if (!active) {
        // Legacy compatibility: the pre-B03 decision endpoint let any
        // eligible reviewer decide an unclaimed submission. Preserve that
        // contract by atomically claiming inside the decision transaction
        // (still a real human reviewer, still eligibility-checked).
        await assertEligibleReviewer(tx, actor.id, row);
        await createAssignment(tx, row, actor.id, actor.id, "SELF_CLAIM");
        row = (await loadRequest(tx, requestId))!;
        active = activeAssignment(row);
      }
      if (!active || active.reviewerId !== actor.id) {
        throw new ConflictError(
          "ASSIGNED_TO_OTHER",
          "This review is assigned to another reviewer; reassign it before deciding.",
          { reviewerName: active?.reviewer.name ?? null },
        );
      }
      let review = row.reviews.find(
        (r) => r.assignmentId === active!.id && r.status === "DRAFT",
      );
      if (!review) {
        review = await tx.review.create({
          data: {
            reviewRequestId: row.id,
            assignmentId: active.id,
            reviewerId: actor.id,
          },
          include: { criterionResults: true },
        });
      }
      if (
        input.expectedVersion !== undefined &&
        input.expectedVersion !== review.version
      ) {
        throw new ConflictError(
          "DRAFT_CONFLICT",
          "This draft changed in another session; refresh before deciding.",
          { currentVersion: review.version },
        );
      }

      const criteria = row.rubricVersion.criteria;
      const requiredCriteria = criteria.filter((c) => c.required);
      // Apply criterion inputs (new scored form and/or legacy booleans).
      const upserts: { criterionId: string; score: number; feedback?: string }[] = [];
      if (input.criteria) {
        if (input.criteria.length !== requiredCriteria.length) {
          throw new ValidationError(
            "INVALID_DECISION",
            `criteria must contain ${requiredCriteria.length} booleans.`,
          );
        }
        input.criteria.forEach((passed, i) => {
          upserts.push({
            criterionId: requiredCriteria[i].id,
            score: passed ? requiredCriteria[i].maxScore : 0,
          });
        });
      }
      for (const item of input.criteriaResults ?? []) {
        const criterion = criteria.find(
          (c) => c.id === item.criterionId || c.key === item.criterionId,
        );
        if (!criterion) {
          throw new ValidationError(
            "UNKNOWN_CRITERION",
            "Criterion does not belong to this review's rubric version.",
          );
        }
        if (item.score < 0 || item.score > criterion.maxScore) {
          throw new ValidationError(
            "SCORE_OUT_OF_RANGE",
            `Score must be between 0 and ${criterion.maxScore}.`,
          );
        }
        upserts.push({
          criterionId: criterion.id,
          score: item.score,
          feedback: item.feedback,
        });
      }
      for (const u of upserts) {
        const criterion = criteria.find((c) => c.id === u.criterionId)!;
        await tx.reviewCriterionResult.upsert({
          where: {
            reviewId_criterionId: { reviewId: review.id, criterionId: u.criterionId },
          },
          update: {
            score: u.score,
            passed: criterionPassed(u.score, criterion.maxScore),
            ...(u.feedback !== undefined
              ? { feedback: sanitizeString(u.feedback).slice(0, 2000) || null }
              : {}),
          },
          create: {
            reviewId: review.id,
            criterionId: u.criterionId,
            score: u.score,
            passed: criterionPassed(u.score, criterion.maxScore),
            feedback: u.feedback
              ? sanitizeString(u.feedback).slice(0, 2000)
              : null,
          },
        });
      }

      const results = await tx.reviewCriterionResult.findMany({
        where: { reviewId: review.id },
      });
      const byCriterion = new Map(results.map((r) => [r.criterionId, r]));
      const score = computeScore(
        criteria.map((c) => ({
          criterionId: c.id,
          required: c.required,
          weight: c.weight,
          maxScore: c.maxScore,
          score: byCriterion.get(c.id)?.score ?? null,
        })),
      );
      const overallFeedback = sanitizeString(
        (input.feedback ?? review.summary ?? "").trim(),
      ).slice(0, 4000);
      const criterionFeedback = results.filter((r) => r.feedback?.trim());

      if (score.missingRequired.length > 0) {
        throw new ValidationError(
          "CRITERIA_INCOMPLETE",
          "All required criteria must be evaluated before a decision.",
          { missing: score.missingRequired },
        );
      }
      if (
        input.outcome === "ACCEPTED" &&
        !acceptanceAllowed(score, row.rubricVersion.passThreshold)
      ) {
        throw new ValidationError(
          "CRITERIA_INCOMPLETE",
          "All criteria must pass to accept.",
          { failed: score.failedRequired, totalScore: score.totalScore },
        );
      }
      if (input.outcome !== "ACCEPTED" && !overallFeedback && criterionFeedback.length === 0) {
        throw new ValidationError(
          "FEEDBACK_REQUIRED",
          input.outcome === "REJECTED"
            ? "A rejection reason is required."
            : "Actionable feedback is required when requesting changes.",
        );
      }

      const now = new Date();
      const ctx = ctxOf(row);
      const adapter = adapterFor(row.submission as SubjectRow);

      await tx.review.update({
        where: { id: review.id },
        data: {
          status: "FINALIZED",
          outcome: input.outcome,
          summary: overallFeedback || review.summary,
          totalScore: score.totalScore,
          finalizedAt: now,
          version: { increment: 1 },
        },
      });
      const decision = await tx.reviewDecision.create({
        data: {
          reviewRequestId: row.id,
          reviewId: review.id,
          decidedById: actor.id,
          outcome: input.outcome,
          reason: overallFeedback || null,
          totalScore: score.totalScore,
          criteriaPassed: score.criteriaPassed,
          criteriaTotal: score.criteriaTotal,
          decidedAt: now,
        },
      });
      await tx.reviewAssignment.update({
        where: { id: active.id },
        data: { status: "COMPLETED", endedAt: now },
      });
      await tx.reviewRequest.update({
        where: { id: row.id },
        data: {
          status: "DECIDED",
          outcome: input.outcome,
          decidedAt: now,
          version: { increment: 1 },
        },
      });
      await tx.submission.update({
        where: { id: row.submissionId },
        data: {
          status: legacy,
          reviewerId: actor.id,
          criteria: requiredCriteria.map(
            (c) => byCriterion.get(c.id)?.passed ?? false,
          ),
        },
      });

      // Publish draft feedback + overall/criterion feedback as one history.
      await tx.reviewFeedback.updateMany({
        where: { reviewId: review.id, visibility: "draft" },
        data: { visibility: "published" },
      });
      if (overallFeedback) {
        await tx.reviewFeedback.create({
          data: {
            submissionId: row.submissionId,
            authorId: actor.id,
            text: overallFeedback,
            resolved: input.outcome === "ACCEPTED",
            reviewId: review.id,
            reviewRequestId: row.id,
            revisionN: row.revisionN,
            visibility: "published",
          },
        });
      }
      for (const result of criterionFeedback) {
        const criterion = criteria.find((c) => c.id === result.criterionId);
        await tx.reviewFeedback.create({
          data: {
            submissionId: row.submissionId,
            authorId: actor.id,
            category: criterion?.title ?? "Technical",
            text: result.feedback!,
            resolved: result.passed,
            reviewId: review.id,
            reviewRequestId: row.id,
            criterionResultId: result.id,
            revisionN: row.revisionN,
            visibility: "published",
          },
        });
      }

      // Evidence: legitimate acceptance only, exactly once.
      let evidence: { id: string } | null = null;
      if (input.outcome === "ACCEPTED") {
        const existingEvidence = await tx.skillEvidence.findUnique({
          where: { submissionId: row.submissionId },
          select: { id: true, reviewRequestId: true },
        });
        if (existingEvidence) {
          throw new ConflictError("ALREADY_ACCEPTED", "Already accepted.", {
            evidenceId: existingEvidence.id,
          });
        }
        evidence = await tx.skillEvidence.create({
          data: {
            id: ctx.evidenceId,
            submissionId: row.submissionId,
            taskId: ctx.taskId,
            projectId: ctx.projectId,
            revision: row.revisionN,
            reviewerName: actor.name,
            criteriaPassed: score.criteriaPassed,
            criteriaTotal: score.criteriaTotal,
            totalScore: score.totalScore,
            reviewRequestId: row.id,
            reviewId: review.id,
          },
          select: { id: true },
        });
      }

      await adapter.onDecision(tx, {
        submission: row.submission as SubjectRow,
        decision: legacy as "accepted" | "changes-requested" | "rejected",
        revisionCount: row.revisionN,
      });

      await recordReviewActivity(tx, {
        reviewRequestId: row.id,
        actorId: actor.id,
        type: "DECIDED",
        dedupeKey: `decided:${row.id}`,
        metadata: {
          outcome: input.outcome,
          totalScore: score.totalScore,
          evidenceId: evidence?.id ?? null,
        },
      });
      await notify(tx, {
        userId: row.contributorId,
        type: `review_${legacy}`,
        text:
          input.outcome === "ACCEPTED"
            ? `Review accepted: ${ctx.title} (revision ${row.revisionN}) for ${row.submissionId}.`
            : input.outcome === "CHANGES_REQUESTED"
              ? `Changes requested for ${ctx.title} (revision ${row.revisionN}) for ${row.submissionId}. See reviewer feedback.`
              : `Review rejected: ${ctx.title} (revision ${row.revisionN}) for ${row.submissionId}. See the reviewer reason.`,
        href: evidence
          ? `/evidence/${evidence.id.toLowerCase()}`
          : ctx.contributorHref,
        dedupeKey: `review_decision:${row.id}`,
      });
      if (evidence) {
        await notify(tx, {
          userId: row.contributorId,
          type: "evidence_issued",
          text: `Skill evidence ${evidence.id} issued for ${ctx.title}.`,
          href: `/evidence/${evidence.id.toLowerCase()}`,
          dedupeKey: `evidence_issued:${evidence.id}`,
        });
      }
      await recordActivity(tx, {
        userId: actor.id,
        type: "review_decision",
        entityType: "submission",
        entityId: row.submissionId,
        title: ctx.title,
        idempotencyKey: `review_decision:${row.submissionId}:${legacy}:${row.revisionN}`,
        metadata: {
          taskId: ctx.taskId ?? undefined,
          projectId: ctx.projectId ?? undefined,
          decision: legacy,
          reviewRequestId: row.id,
        },
      });
      await recordActivity(tx, {
        userId: row.contributorId,
        type: "review_completed",
        entityType: "submission",
        entityId: row.submissionId,
        title: ctx.title,
        idempotencyKey: `review_completed:${row.id}`,
        metadata: { outcome: input.outcome, reviewRequestId: row.id },
      });
      if (evidence) {
        await recordActivity(tx, {
          userId: row.contributorId,
          type: "evidence_issued",
          entityType: "evidence",
          entityId: evidence.id,
          title: ctx.title,
          idempotencyKey: `evidence_issued:${evidence.id}`,
          metadata: {
            taskId: ctx.taskId ?? undefined,
            projectId: ctx.projectId ?? undefined,
          },
        });
        await evaluateAchievements(tx, row.contributorId);
      }

      return {
        ok: true,
        decision: legacy,
        outcome: input.outcome,
        evidenceId: evidence?.id ?? undefined,
        reviewRequestId: row.id,
        reviewId: review.id,
        decisionId: decision.id,
        totalScore: score.totalScore,
        criteriaPassed: score.criteriaPassed,
        criteriaTotal: score.criteriaTotal,
      };
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError(
        "DECISION_CONFLICT",
        "This review was already decided concurrently; refresh to see the outcome.",
      );
    }
    throw err;
  }
}

/** Open a cycle for a new revision (used by domain submission flows). */
export { createReviewRequest };
export type { ReviewDomain, ReviewOutcome };
export { legacyToOutcome };
