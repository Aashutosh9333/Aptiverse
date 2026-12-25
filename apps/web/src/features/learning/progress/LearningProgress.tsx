"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ProgressHeader } from "./components/ProgressHeader";
import { ProgressTabs } from "./components/ProgressTabs";
import { LearningMetrics } from "./components/LearningMetrics";
import { LearningActivityChart } from "./components/LearningActivityChart";
import { WeeklyGoalCard } from "./components/WeeklyGoalCard";
import { LearningPathProgressGrid } from "./components/LearningPathProgressGrid";
import { LearningHeatmap } from "./components/LearningHeatmap";
import { TechnicalSkillsTable } from "./components/TechnicalSkillsTable";
import { LearningGoals } from "./components/LearningGoals";
import { MilestoneTimeline } from "./components/MilestoneTimeline";
import { RecentLearningActivity } from "./components/RecentLearningActivity";
import { ReviewerAnalyticsCard } from "./components/ReviewerAnalyticsCard";
import { RecommendedNextSteps } from "./components/RecommendedNextSteps";
import { LearningPathProgressDrawer } from "./drawers/LearningPathProgressDrawer";
import { SkillDetailDrawer } from "./drawers/SkillDetailDrawer";
import { ActivityDetailDrawer } from "./drawers/ActivityDetailDrawer";
import { LearningGoalDialog } from "./dialogs/LearningGoalDialog";
import { ExportProgressDialog } from "./dialogs/ExportProgressDialog";
import { useLearningProgress } from "./hooks/useLearningProgress";
import { useLearningActivity } from "./hooks/useLearningActivity";
import { useLearningGoals } from "./hooks/useLearningGoals";
import { useSkillProgress } from "./hooks/useSkillProgress";
import type {
  ActivityItem,
  NextStep,
  PathProgress,
} from "./types/progress.types";

// P14 Learning Progress — composition only. Real analytics from
// /api/v1/analytics/me/* + /api/v1/goals (B01). Guests see a sign-in state;
// there is no sample-data fallback.
export function LearningProgress() {
  const p = useLearningProgress();
  const activity = useLearningActivity(p.tz, p.signedIn);
  const goalsState = useLearningGoals(p.signedIn);
  const skillState = useSkillProgress(p.signedIn);
  const [path, setPath] = useState<PathProgress | null>(null);
  const [activityItem, setActivityItem] = useState<ActivityItem | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const show = (...tabs: string[]) => p.tab === "Overview" || tabs.includes(p.tab);

  const paths: PathProgress[] = useMemo(
    () =>
      p.courses.map((c) => ({
        id: c.pathId,
        title: c.title,
        level: c.status === "live" ? "Live path" : c.status,
        total: c.totalLessons,
        done: c.completedLessons,
        last: c.lastActivityAt
          ? new Date(c.lastActivityAt).toLocaleDateString()
          : "No completed lessons yet",
        lesson: c.nextLesson?.title ?? "All lessons completed",
        href: c.nextLesson?.href ?? c.href,
        tech: [],
      })),
    [p.courses],
  );

  const nextSteps: NextStep[] = useMemo(
    () =>
      p.courses
        .filter((c) => c.nextLesson)
        .slice(0, 3)
        .map((c) => ({
          t: `Continue: ${c.nextLesson!.title}`,
          why: `Next lesson in ${c.title}`,
          dur: "",
          href: c.nextLesson!.href,
        })),
    [p.courses],
  );

  const milestones = useMemo(
    () =>
      p.achievements
        .filter((a) => a.earned)
        .map((a) => ({
          t: `${a.title} — ${a.description}`,
          when: a.earnedAt
            ? new Date(a.earnedAt).toLocaleDateString()
            : "",
        })),
    [p.achievements],
  );

  const activeGoal =
    goalsState.goals.find((g) => g.status === "In Progress") ??
    goalsState.goals[0] ??
    null;

  const exportRows = useMemo<Record<string, string[]>>(() => {
    const o = p.overview;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    return {
      Metrics: o
        ? [
            `metrics,lessons_completed,${o.completedLessons}`,
            `metrics,enrolled_lessons,${o.enrolledLessons}`,
            `metrics,active_paths,${o.enrollments}`,
            `metrics,streak_days,${o.streak.currentStreak}`,
            `metrics,activity_in_range,${o.activityInRange}`,
            `metrics,learning_time,${o.learningTime.available ? `${o.learningTime.measuredSeconds ?? 0} measured seconds` : "not tracked"}`,
          ]
        : [],
      Paths: paths.map(
        (x) => `paths,${esc(x.title)},${x.done}/${x.total}`,
      ),
      Skills: skillState.skills.map(
        (s) =>
          `skills,${esc(s.name)},${s.pct}% task coverage; ${s.evidence} evidence`,
      ),
      Goals: goalsState.goals.map(
        (g) => `goals,${esc(g.title)},${g.pct === null ? "unavailable" : `${g.pct}%`}`,
      ),
      Activity: activity.recent.map(
        (a) => `activity,${esc(a.t)},${esc(`${a.p} · ${a.when}`)}`,
      ),
    };
  }, [p.overview, paths, skillState.skills, goalsState.goals, activity.recent]);

  const header = (
    <>
      <ProgressHeader
        range={p.range}
        onRange={p.setRange}
        onExport={() => setExportOpen(true)}
        onSetGoal={goalsState.openCreate}
        liveLine={
          p.signedIn && p.overview
            ? `Live: ${p.overview.enrollments} enrolled · ${p.overview.completedLessons} lessons completed by you · ${p.overview.evidence} evidence records`
            : "Your real learning analytics, from your account activity."
        }
      />
      <ProgressTabs tab={p.tab} onTab={p.setTab} />
      {p.msg ? (
        <p role="status" className="text-sm font-medium text-primary-strong">
          {p.msg}
        </p>
      ) : null}
    </>
  );

  if (p.authChecked && !p.signedIn) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-4">
        {header}
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display text-lg font-bold">Sign in to see your progress</p>
          <p className="mt-1 text-sm text-muted">
            Learning analytics are personal — enrollments, streaks, goals and
            achievements come from your account. There is no sample data here.
          </p>
          <Link
            href="/home"
            className="mt-4 inline-block rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (p.isLoading || activity.isLoading) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-4" aria-busy="true">
        {header}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-subtle" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-surface-subtle" />
      </div>
    );
  }

  const error = p.error ?? activity.error ?? goalsState.error ?? skillState.error;
  if (error) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-4">
        {header}
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center" role="alert">
          <p className="font-display text-lg font-bold">Progress unavailable</p>
          <p className="mt-1 text-sm text-muted">{error.message}</p>
          <button
            onClick={p.refetch}
            className="mt-4 rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      {header}

      <LearningMetrics overview={p.overview} />
      <ReviewerAnalyticsCard />

      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <LearningActivityChart
          bars={activity.bars}
          period={activity.period}
          onPeriod={activity.setPeriod}
          weekTotalLabel={activity.weekTotalLabel}
          dailyAverageLabel={activity.dailyAverageLabel}
          goalDays={activity.goalDays}
        />
        <WeeklyGoalCard
          goal={activeGoal}
          weekDays={activity.weekDays}
          onEditGoal={goalsState.openCreate}
        />
      </section>

      {show("Learning Paths") ? (
        <LearningPathProgressGrid paths={paths} onDetails={setPath} />
      ) : null}

      {show("Activity") ? (
        <LearningHeatmap
          heat={activity.heat}
          activeDays={p.overview?.streak.activeDays ?? 0}
          longest={p.overview?.streak.longestStreak ?? 0}
          currentStreak={p.overview?.streak.currentStreak ?? 0}
          totalActivities={activity.totalInRange}
        />
      ) : null}

      {show("Skills") ? (
        <TechnicalSkillsTable skills={skillState.skills} onDetails={skillState.setSelected} />
      ) : null}

      {show("Goals") ? (
        <section className="grid gap-4 xl:grid-cols-2">
          <LearningGoals
            goals={goalsState.goals}
            onManage={goalsState.openCreate}
            onEdit={goalsState.openEdit}
          />
          <MilestoneTimeline items={milestones} />
        </section>
      ) : null}

      {show("Activity") ? (
        <section className="grid gap-4 xl:grid-cols-2">
          <RecentLearningActivity items={activity.recent} onDetails={setActivityItem} />
          <RecommendedNextSteps steps={nextSteps} />
        </section>
      ) : null}

      <LearningPathProgressDrawer path={path} onClose={() => setPath(null)} />
      <SkillDetailDrawer skill={skillState.selected} onClose={() => skillState.setSelected(null)} />
      <ActivityDetailDrawer activity={activityItem} onClose={() => setActivityItem(null)} />
      <LearningGoalDialog
        open={goalsState.goalOpen}
        editing={goalsState.editing}
        onClose={() => goalsState.setGoalOpen(false)}
        saving={goalsState.saving}
        onSave={(input) => {
          void goalsState
            .saveGoal(input)
            .then(() => p.setMsg("Learning goal saved."))
            .catch((e: Error) => p.setMsg(`Could not save goal: ${e.message}`));
        }}
        onDelete={(id) => {
          void goalsState
            .deleteGoal(id)
            .then(() => p.setMsg("Learning goal deleted."))
            .catch((e: Error) => p.setMsg(`Could not delete goal: ${e.message}`));
        }}
      />
      <ExportProgressDialog
        open={exportOpen}
        range={p.range}
        rowsBySection={exportRows}
        onClose={() => setExportOpen(false)}
        onExported={p.setMsg}
      />
    </div>
  );
}
