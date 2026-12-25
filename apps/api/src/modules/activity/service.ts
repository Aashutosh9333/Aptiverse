import type { Prisma, PrismaClient } from "@prisma/client";

// LearningActivity recording (B01.06). Activities are server-generated from
// verified operations only — there is no client-facing "create activity"
// endpoint. Callers pass the transaction client so the activity commits or
// rolls back together with the operation it describes. Idempotency: the
// (userId, idempotencyKey) unique constraint + skipDuplicates makes retries
// and backfill safe.

export type DbLike = PrismaClient | Prisma.TransactionClient;

export const ACTIVITY_TYPES = [
  "course_enrolled",
  "lesson_completed",
  "quiz_attempted",
  "resource_saved",
  "resource_submitted",
  "task_claimed",
  "submission_revision",
  "review_decision",
  "evidence_issued",
  "feedback_responded",
  // B02 project workspace events (entityType project_enrollment).
  "project_enrolled",
  "project_task_completed",
  "project_milestone_completed",
  "project_submitted",
  "project_review_decision",
  "project_verified",
  // B03 unified review engine events.
  "review_requested",
  "review_completed",
  // B12 community participation (achievement source only; reputation is a
  // separate B12 ledger and creating/answering earns 0 reputation).
  "community_thread_created",
  "community_answer_submitted",
  "community_answer_accepted",
  // B13 research workspace (entityType research_paper).
  "research_paper_saved",
  "research_paper_completed",
  "research_annotation_created",
  "research_notebook_saved",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export interface RecordActivityInput {
  userId: string;
  type: ActivityType;
  entityType: string;
  entityId: string;
  title?: string;
  /** Stable per logical event, e.g. `lesson_completed:<topicId>`. */
  idempotencyKey: string;
  occurredAt?: Date;
  /** Only when truly measured; omit otherwise (kind stays "unavailable"). */
  durationSeconds?: number;
  durationKind?: "measured" | "estimated" | "unavailable";
  metadata?: Prisma.InputJsonValue;
}

export async function recordActivity(
  tx: DbLike,
  input: RecordActivityInput,
): Promise<void> {
  await tx.learningActivity.createMany({
    data: [
      {
        userId: input.userId,
        type: input.type,
        entityType: input.entityType,
        entityId: input.entityId,
        title: input.title ?? null,
        idempotencyKey: input.idempotencyKey,
        occurredAt: input.occurredAt ?? new Date(),
        durationSeconds: input.durationSeconds ?? null,
        durationKind:
          input.durationKind ??
          (input.durationSeconds !== undefined ? "measured" : "unavailable"),
        metadata: input.metadata ?? undefined,
      },
    ],
    skipDuplicates: true,
  });
}

// ---------------------------------------------------------------------------
// Achievements (B01.10): deterministic definitions, evaluated from real
// counts. An achievement is a milestone marker, never skill evidence.
// ---------------------------------------------------------------------------

export interface AchievementDef {
  code: string;
  title: string;
  description: string;
  /** Activity type counted, or "evidence" for SkillEvidence rows. */
  source: ActivityType | "evidence";
  threshold: number;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { code: "first_enrollment", title: "First Steps", description: "Enrolled in a learning path", source: "course_enrolled", threshold: 1 },
  { code: "first_lesson", title: "Lesson One Done", description: "Completed your first lesson", source: "lesson_completed", threshold: 1 },
  { code: "five_lessons", title: "Building Momentum", description: "Completed 5 lessons", source: "lesson_completed", threshold: 5 },
  { code: "first_quiz", title: "Quiz Taker", description: "Attempted your first quiz", source: "quiz_attempted", threshold: 1 },
  { code: "first_claim", title: "Contributor", description: "Claimed your first contribution task", source: "task_claimed", threshold: 1 },
  { code: "first_submission", title: "Shipped It", description: "Submitted your first revision", source: "submission_revision", threshold: 1 },
  { code: "first_evidence", title: "Verified Work", description: "Earned your first skill evidence", source: "evidence", threshold: 1 },
  { code: "first_project", title: "Project Starter", description: "Enrolled in your first project", source: "project_enrolled", threshold: 1 },
  { code: "first_project_submission", title: "Project Shipped", description: "Submitted your first project for review", source: "project_submitted", threshold: 1 },
  { code: "ten_activities", title: "Consistent Learner", description: "Recorded 10 learning activities", source: "lesson_completed", threshold: 10 },
  // B12 community milestones (markers only — not reputation, not evidence).
  { code: "first_discussion", title: "Conversation Starter", description: "Published your first community discussion", source: "community_thread_created", threshold: 1 },
  { code: "first_answer", title: "Helpful Voice", description: "Submitted your first community answer", source: "community_answer_submitted", threshold: 1 },
  { code: "first_accepted_answer", title: "Accepted Answer", description: "Had an answer accepted by the discussion author", source: "community_answer_accepted", threshold: 1 },
  { code: "five_accepted_answers", title: "Trusted Helper", description: "Had 5 answers accepted", source: "community_answer_accepted", threshold: 5 },
];

/** Counts per achievement source for one user (DB aggregation, bounded). */
export async function achievementProgress(
  tx: DbLike,
  userId: string,
): Promise<Map<string, number>> {
  const [byType, evidence] = await Promise.all([
    tx.learningActivity.groupBy({
      by: ["type"],
      where: { userId },
      _count: { _all: true },
    }),
    tx.skillEvidence.count({
      where: { submission: { contributorId: userId } },
    }),
  ]);
  const counts = new Map<string, number>();
  for (const row of byType) counts.set(row.type, row._count._all);
  counts.set("evidence", evidence);
  // ten_activities counts all activity, not only lessons.
  const total = byType.reduce((a, r) => a + r._count._all, 0);
  counts.set("ten_activities_total", total);
  return counts;
}

function progressFor(def: AchievementDef, counts: Map<string, number>): number {
  if (def.code === "ten_activities") {
    return counts.get("ten_activities_total") ?? 0;
  }
  return counts.get(def.source) ?? 0;
}

/**
 * Unlock every achievement whose threshold is met. Idempotent via the
 * (userId, code) unique constraint. Returns newly earned codes.
 */
export async function evaluateAchievements(
  tx: DbLike,
  userId: string,
): Promise<string[]> {
  const counts = await achievementProgress(tx, userId);
  const earned = ACHIEVEMENT_DEFS.filter(
    (d) => progressFor(d, counts) >= d.threshold,
  );
  if (earned.length === 0) return [];
  const existing = await tx.userAchievement.findMany({
    where: { userId, code: { in: earned.map((d) => d.code) } },
    select: { code: true },
  });
  const have = new Set(existing.map((e) => e.code));
  const fresh = earned.filter((d) => !have.has(d.code));
  if (fresh.length > 0) {
    await tx.userAchievement.createMany({
      data: fresh.map((d) => ({ userId, code: d.code })),
      skipDuplicates: true,
    });
  }
  return fresh.map((d) => d.code);
}

export { progressFor as achievementProgressFor };
