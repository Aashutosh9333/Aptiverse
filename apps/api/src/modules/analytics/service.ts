import { db } from "../../lib/db.js";
import { ValidationError } from "../../shared/errors.js";
import {
  ACHIEVEMENT_DEFS,
  achievementProgress,
  achievementProgressFor,
  evaluateAchievements,
} from "../activity/service.js";

// Learning analytics (B01.07): every number is aggregated in PostgreSQL from
// real rows. Learning time is explicit-unavailable unless measured durations
// exist — estimates are never presented as tracked time. Day bucketing uses
// the request timezone (IANA, validated); stored timestamps stay UTC.

export interface RangeParams {
  days: number;
  tz: string;
  from: Date;
  to: Date;
}

export function parseRange(query: Record<string, unknown>): RangeParams {
  const daysRaw = Number(query.days ?? 30);
  if (!Number.isInteger(daysRaw) || daysRaw < 1 || daysRaw > 366) {
    throw new ValidationError(
      "INVALID_RANGE",
      "days must be an integer between 1 and 366.",
    );
  }
  const tz = typeof query.tz === "string" && query.tz ? query.tz : "UTC";
  try {
    // Throws RangeError for unknown IANA names.
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
  } catch {
    throw new ValidationError("INVALID_TIMEZONE", `Unknown timezone: ${tz}`);
  }
  const to = new Date();
  const from = new Date(to.getTime() - daysRaw * 86_400_000);
  return { days: daysRaw, tz, from, to };
}

/** YYYY-MM-DD calendar date of an instant in the given timezone. */
export function dateKeyInTz(instant: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

function shiftDateKey(key: string, deltaDays: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/** Daily activity counts (DB aggregation in tz) + zero-filled series. */
export async function dailyActivity(
  userId: string,
  range: RangeParams,
): Promise<{ date: string; count: number }[]> {
  const rows = await db.$queryRaw<{ day: string; count: bigint }[]>`
    SELECT to_char(("occurredAt" AT TIME ZONE 'UTC' AT TIME ZONE ${range.tz})::date,
                   'YYYY-MM-DD') AS day,
           count(*)::bigint AS count
    FROM "LearningActivity"
    WHERE "userId" = ${userId}
      AND "occurredAt" >= ${range.from} AND "occurredAt" <= ${range.to}
    GROUP BY day ORDER BY day ASC`;
  const byDay = new Map(rows.map((r) => [r.day, Number(r.count)]));
  const series: { date: string; count: number }[] = [];
  const endKey = dateKeyInTz(range.to, range.tz);
  for (let i = range.days - 1; i >= 0; i -= 1) {
    const key = shiftDateKey(endKey, -i);
    series.push({ date: key, count: byDay.get(key) ?? 0 });
  }
  return series;
}

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  lastActiveDate: string | null;
  timezone: string;
}

/** Streak over the last 366 days in the user's timezone. Today-grace: a
 *  streak ending yesterday still counts as current until today ends. */
export async function streak(userId: string, tz: string): Promise<StreakInfo> {
  const from = new Date(Date.now() - 366 * 86_400_000);
  const rows = await db.$queryRaw<{ day: string }[]>`
    SELECT DISTINCT to_char(("occurredAt" AT TIME ZONE 'UTC' AT TIME ZONE ${tz})::date,
                            'YYYY-MM-DD') AS day
    FROM "LearningActivity"
    WHERE "userId" = ${userId} AND "occurredAt" >= ${from}
    ORDER BY day ASC`;
  const days = rows.map((r) => r.day);
  const set = new Set(days);
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of days) {
    run = prev !== null && shiftDateKey(prev, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = day;
  }
  const today = dateKeyInTz(new Date(), tz);
  let cursor = set.has(today) ? today : shiftDateKey(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return {
    currentStreak: current,
    longestStreak: longest,
    activeDays: days.length,
    lastActiveDate: days.length ? days[days.length - 1] : null,
    timezone: tz,
  };
}

export async function learningTime(userId: string, range: RangeParams) {
  const agg = await db.learningActivity.aggregate({
    where: {
      userId,
      occurredAt: { gte: range.from, lte: range.to },
      durationKind: "measured",
      durationSeconds: { not: null },
    },
    _sum: { durationSeconds: true },
    _count: { _all: true },
  });
  const measuredSeconds = agg._sum.durationSeconds ?? 0;
  const available = agg._count._all > 0;
  return {
    available,
    measuredSeconds: available ? measuredSeconds : null,
    measuredSessions: agg._count._all,
    estimatedSeconds: null,
    note: available
      ? "Measured session time only; estimates are not included."
      : "Learning time is not tracked yet — no measured sessions exist. Activity counts are shown instead of invented hours.",
  };
}

export async function overview(userId: string, range: RangeParams) {
  // Same core counts as GET /dashboard (reused definitions, B01.08).
  const [
    enrollments,
    completedLessons,
    submissions,
    evidence,
    activityInRange,
    quizAgg,
    streakInfo,
    time,
    activeGoals,
    achievements,
  ] = await Promise.all([
    db.enrollment.count({ where: { userId } }),
    db.topicProgress.count({ where: { userId, status: "completed" } }),
    db.submission.count({ where: { contributorId: userId } }),
    db.skillEvidence.count({ where: { submission: { contributorId: userId } } }),
    db.learningActivity.count({
      where: { userId, occurredAt: { gte: range.from, lte: range.to } },
    }),
    db.quizAttempt.aggregate({
      where: { userId },
      _count: { _all: true },
    }),
    streak(userId, range.tz),
    learningTime(userId, range),
    db.learningGoal.count({ where: { userId, status: "active" } }),
    db.userAchievement.count({ where: { userId } }),
  ]);
  const enrolledTopics = await db.topic.count({
    where: {
      status: "live",
      path: { enrollments: { some: { userId } } },
    },
  });
  return {
    range: { days: range.days, timezone: range.tz },
    enrollments,
    completedLessons,
    enrolledLessons: enrolledTopics,
    submissions,
    evidence,
    quizAttempts: quizAgg._count._all,
    activityInRange,
    activeGoals,
    achievements,
    streak: streakInfo,
    learningTime: time,
  };
}

export async function courses(userId: string) {
  const enrollments = await db.enrollment.findMany({
    where: { userId },
    include: {
      path: {
        include: {
          topics: {
            where: { status: "live" },
            orderBy: { position: "asc" },
            select: { id: true, slug: true, title: true, module: true },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  const progress = await db.topicProgress.findMany({
    where: { userId, status: "completed" },
    select: { topicId: true, completedAt: true },
  });
  const doneIds = new Set(progress.map((p) => p.topicId));
  const lastByTopic = new Map(
    progress.map((p) => [p.topicId, p.completedAt]),
  );
  return enrollments.map((e) => {
    const topics = e.path.topics;
    const done = topics.filter((t) => doneIds.has(t.id));
    const next = topics.find((t) => !doneIds.has(t.id)) ?? null;
    const lastActivity = done
      .map((t) => lastByTopic.get(t.id))
      .filter((d): d is Date => Boolean(d))
      .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
    return {
      pathId: e.path.id,
      slug: e.path.slug,
      title: e.path.title,
      status: e.path.status,
      enrolledAt: e.createdAt,
      totalLessons: topics.length,
      completedLessons: done.length,
      pct: topics.length
        ? Math.round((done.length / topics.length) * 100)
        : 0,
      lastActivityAt: lastActivity,
      nextLesson: next
        ? {
            slug: next.slug,
            title: next.title,
            href: `/learn/${e.path.slug}/${next.slug}`,
          }
        : null,
      href: `/learn/${e.path.slug}`,
    };
  });
}

export interface SkillRow {
  name: string;
  /** Tasks carrying this skill that the user claimed/submitted (exposure). */
  exposureTasks: number;
  /** Total available tasks carrying this skill (denominator). */
  totalTasks: number;
  /** exposure/total as % — coverage, not a proficiency score. */
  coveragePct: number;
  /** Evidence records backing this skill (verified). */
  evidence: number;
  verified: boolean;
  savedResources: number;
}

/** Exposure vs verified skills. No UserSkillProgress table: fully derivable. */
export async function skills(userId: string): Promise<SkillRow[]> {
  const [allTasks, mySubmissions, saved, projectEnrollments] = await Promise.all([
    db.contributionTask.findMany({ select: { id: true, skills: true } }),
    db.submission.findMany({
      where: { contributorId: userId },
      select: {
        task: { select: { skills: true } },
        evidence: { select: { id: true } },
      },
    }),
    db.savedResource.findMany({
      where: { userId },
      select: { resource: { select: { tags: true } } },
    }),
    // B02: project required skills count as exposure; evidence-backed
    // project skills count as verified (same definitions as tasks).
    db.projectEnrollment.findMany({
      where: { userId },
      select: {
        verifiedAt: true,
        project: {
          select: {
            skills: {
              where: { kind: "required" },
              select: { skill: { select: { name: true } } },
            },
          },
        },
        submission: { select: { evidence: { select: { id: true } } } },
      },
    }),
  ]);
  const map = new Map<string, SkillRow>();
  const ensure = (name: string): SkillRow => {
    let row = map.get(name);
    if (!row) {
      row = {
        name,
        exposureTasks: 0,
        totalTasks: 0,
        coveragePct: 0,
        evidence: 0,
        verified: false,
        savedResources: 0,
      };
      map.set(name, row);
    }
    return row;
  };
  for (const t of allTasks) for (const s of t.skills) ensure(s).totalTasks += 1;
  for (const sub of mySubmissions) {
    for (const s of sub.task?.skills ?? []) {
      const row = ensure(s);
      row.exposureTasks += 1;
      if (sub.evidence) row.evidence += 1;
    }
  }
  for (const s of saved) {
    for (const tag of s.resource.tags) ensure(tag).savedResources += 1;
  }
  for (const enrollment of projectEnrollments) {
    for (const ps of enrollment.project.skills) {
      const row = ensure(ps.skill.name);
      row.exposureTasks += 1;
      if (enrollment.submission?.evidence) row.evidence += 1;
    }
  }
  const rows = [...map.values()].filter(
    (r) => r.exposureTasks > 0 || r.evidence > 0 || r.savedResources > 0,
  );
  for (const r of rows) {
    r.coveragePct = r.totalTasks
      ? Math.round((r.exposureTasks / r.totalTasks) * 100)
      : 0;
    r.verified = r.evidence > 0;
  }
  return rows.sort(
    (a, b) => b.evidence - a.evidence || b.exposureTasks - a.exposureTasks || a.name.localeCompare(b.name),
  );
}

export async function quizzes(userId: string, range: RangeParams) {
  const [attempts, correct, byTopic, recent] = await Promise.all([
    db.quizAttempt.count({
      where: { userId, createdAt: { gte: range.from, lte: range.to } },
    }),
    db.quizAttempt.count({
      where: { userId, correct: true, createdAt: { gte: range.from, lte: range.to } },
    }),
    db.quizAttempt.groupBy({
      by: ["topicId"],
      where: { userId },
      _count: { _all: true },
    }),
    db.quizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { topic: { select: { title: true, slug: true } } },
    }),
  ]);
  const topics = await db.topic.findMany({
    where: { id: { in: byTopic.map((b) => b.topicId) } },
    select: { id: true, title: true, slug: true },
  });
  const titleById = new Map(topics.map((t) => [t.id, t]));
  const correctByTopic = await db.quizAttempt.groupBy({
    by: ["topicId"],
    where: { userId, correct: true },
    _count: { _all: true },
  });
  const correctMap = new Map(correctByTopic.map((c) => [c.topicId, c._count._all]));
  return {
    range: { days: range.days, timezone: range.tz },
    attempts,
    correct,
    accuracyPct: attempts ? Math.round((correct / attempts) * 100) : null,
    byTopic: byTopic.map((b) => ({
      topicId: b.topicId,
      title: titleById.get(b.topicId)?.title ?? "Lesson",
      slug: titleById.get(b.topicId)?.slug ?? null,
      attempts: b._count._all,
      correct: correctMap.get(b.topicId) ?? 0,
    })),
    recent: recent.map((r) => ({
      id: r.id,
      topicTitle: r.topic.title,
      correct: r.correct,
      createdAt: r.createdAt,
    })),
  };
}

export async function contributions(userId: string, range: RangeParams) {
  const [claims, byStatus, revisions, evidence, reviewsGiven] =
    await Promise.all([
      db.taskClaim.count({ where: { userId } }),
      db.submission.groupBy({
        by: ["status"],
        where: { contributorId: userId },
        _count: { _all: true },
      }),
      db.submissionRevision.count({
        where: {
          submission: { contributorId: userId },
          createdAt: { gte: range.from, lte: range.to },
        },
      }),
      db.skillEvidence.count({
        where: { submission: { contributorId: userId } },
      }),
      db.submission.count({ where: { reviewerId: userId } }),
    ]);
  return {
    range: { days: range.days, timezone: range.tz },
    claims,
    submissionsByStatus: Object.fromEntries(
      byStatus.map((s) => [s.status, s._count._all]),
    ),
    revisionsInRange: revisions,
    evidence,
    reviewsGiven,
  };
}

export async function achievements(userId: string) {
  // Lazy deterministic evaluation so unlocks appear even for backfilled data.
  await evaluateAchievements(db, userId);
  const [earned, counts] = await Promise.all([
    db.userAchievement.findMany({
      where: { userId },
      orderBy: { earnedAt: "desc" },
    }),
    achievementProgress(db, userId),
  ]);
  const earnedByCode = new Map(earned.map((e) => [e.code, e.earnedAt]));
  return ACHIEVEMENT_DEFS.map((def) => ({
    code: def.code,
    title: def.title,
    description: def.description,
    threshold: def.threshold,
    progress: Math.min(achievementProgressFor(def, counts), def.threshold),
    earned: earnedByCode.has(def.code),
    earnedAt: earnedByCode.get(def.code) ?? null,
    note: "Milestone marker only — not skill evidence.",
  }));
}
