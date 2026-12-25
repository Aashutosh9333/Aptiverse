import type { PrismaClient } from "@prisma/client";
import { evaluateAchievements, recordActivity } from "./service.js";

// Idempotent backfill of LearningActivity from pre-B01 rows (B01.06).
// Only rows with a reliable timestamp + owner are converted; nothing is
// estimated or invented (no durations, no synthetic streak days).
// Safe to run repeatedly: idempotency keys are deterministic per source row.
// Invoked by prisma/seed.ts so existing databases gain history on seed.

export interface BackfillReport {
  enrollments: number;
  lessons: number;
  quizzes: number;
  savedResources: number;
  resourceSubmissions: number;
  claims: number;
  revisions: number;
  evidence: number;
  achievementsEvaluatedFor: number;
}

export async function backfillLearningActivity(
  db: PrismaClient,
): Promise<BackfillReport> {
  const report: BackfillReport = {
    enrollments: 0,
    lessons: 0,
    quizzes: 0,
    savedResources: 0,
    resourceSubmissions: 0,
    claims: 0,
    revisions: 0,
    evidence: 0,
    achievementsEvaluatedFor: 0,
  };
  const users = new Set<string>();

  const enrollments = await db.enrollment.findMany({
    include: { path: { select: { title: true, slug: true } } },
  });
  for (const e of enrollments) {
    users.add(e.userId);
    await recordActivity(db, {
      userId: e.userId,
      type: "course_enrolled",
      entityType: "learning_path",
      entityId: e.pathId,
      title: e.path.title,
      idempotencyKey: `course_enrolled:${e.pathId}`,
      occurredAt: e.createdAt,
      metadata: { slug: e.path.slug, backfilled: true },
    });
    report.enrollments += 1;
  }

  const completed = await db.topicProgress.findMany({
    where: { status: "completed", completedAt: { not: null } },
    include: { topic: { select: { title: true, slug: true } } },
  });
  for (const p of completed) {
    users.add(p.userId);
    await recordActivity(db, {
      userId: p.userId,
      type: "lesson_completed",
      entityType: "topic",
      entityId: p.topicId,
      title: p.topic.title,
      idempotencyKey: `lesson_completed:${p.topicId}`,
      occurredAt: p.completedAt as Date,
      metadata: { slug: p.topic.slug, backfilled: true },
    });
    report.lessons += 1;
  }

  const quizzes = await db.quizAttempt.findMany({
    include: { topic: { select: { title: true, slug: true } } },
  });
  for (const q of quizzes) {
    users.add(q.userId);
    await recordActivity(db, {
      userId: q.userId,
      type: "quiz_attempted",
      entityType: "topic",
      entityId: q.topicId,
      title: q.topic.title,
      idempotencyKey: `quiz_attempted:${q.id}`,
      occurredAt: q.createdAt,
      metadata: { slug: q.topic.slug, correct: q.correct, backfilled: true },
    });
    report.quizzes += 1;
  }

  const saved = await db.savedResource.findMany({
    include: { resource: { select: { title: true } } },
  });
  for (const s of saved) {
    users.add(s.userId);
    await recordActivity(db, {
      userId: s.userId,
      type: "resource_saved",
      entityType: "resource",
      entityId: s.resourceId,
      title: s.resource.title,
      idempotencyKey: `resource_saved:${s.resourceId}`,
      occurredAt: s.createdAt,
      metadata: { backfilled: true },
    });
    report.savedResources += 1;
  }

  const subs = await db.resourceSubmission.findMany();
  for (const s of subs) {
    users.add(s.userId);
    await recordActivity(db, {
      userId: s.userId,
      type: "resource_submitted",
      entityType: "resource_submission",
      entityId: s.id,
      title: s.title,
      idempotencyKey: `resource_submitted:${s.id}`,
      occurredAt: s.createdAt,
      metadata: { backfilled: true },
    });
    report.resourceSubmissions += 1;
  }

  const claims = await db.taskClaim.findMany({
    include: { task: { select: { title: true } } },
  });
  for (const c of claims) {
    users.add(c.userId);
    await recordActivity(db, {
      userId: c.userId,
      type: "task_claimed",
      entityType: "task",
      entityId: c.taskId,
      title: c.task.title,
      idempotencyKey: `task_claimed:${c.taskId}`,
      occurredAt: c.createdAt,
      metadata: { backfilled: true },
    });
    report.claims += 1;
  }

  const revisions = await db.submissionRevision.findMany({
    include: {
      submission: {
        select: { contributorId: true, taskId: true, task: { select: { title: true } }, projectEnrollment: { select: { project: { select: { title: true } } } } },
      },
    },
  });
  for (const r of revisions) {
    users.add(r.submission.contributorId);
    await recordActivity(db, {
      userId: r.submission.contributorId,
      type: "submission_revision",
      entityType: "submission",
      entityId: r.submissionId,
      title: r.submission.task?.title ?? r.submission.projectEnrollment?.project.title ?? r.submissionId,
      idempotencyKey: `submission_revision:${r.id}`,
      occurredAt: r.createdAt,
      metadata: { taskId: r.submission.taskId, n: r.n, backfilled: true },
    });
    report.revisions += 1;
  }

  const evidence = await db.skillEvidence.findMany({
    include: {
      submission: {
        select: { contributorId: true, task: { select: { title: true } }, projectEnrollment: { select: { project: { select: { title: true } } } } },
      },
    },
  });
  for (const ev of evidence) {
    users.add(ev.submission.contributorId);
    await recordActivity(db, {
      userId: ev.submission.contributorId,
      type: "evidence_issued",
      entityType: "evidence",
      entityId: ev.id,
      title: ev.submission.task?.title ?? ev.submission.projectEnrollment?.project.title ?? ev.id,
      idempotencyKey: `evidence_issued:${ev.id}`,
      occurredAt: ev.createdAt,
      metadata: { taskId: ev.taskId, backfilled: true },
    });
    report.evidence += 1;
  }

  for (const userId of users) {
    await evaluateAchievements(db, userId);
    report.achievementsEvaluatedFor += 1;
  }
  return report;
}
