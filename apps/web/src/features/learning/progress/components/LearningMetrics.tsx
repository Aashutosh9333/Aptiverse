"use client";
import { BookOpenCheck, Clock, Flame, Route } from "lucide-react";
import type { Overview } from "../services/progress.api";
import { calculateProgress } from "../utils/calculateProgress";
import { formatLearningTime } from "../utils/formatLearningTime";

export function LearningMetrics({ overview }: { overview?: Overview }) {
  const o = overview;
  const lessonPct = o ? calculateProgress(o.completedLessons, o.enrolledLessons) : 0;
  const time = o?.learningTime;
  const metrics = [
    {
      icon: Clock, label: "Total Learning Time",
      value: time?.available && time.measuredSeconds !== null
        ? formatLearningTime(time.measuredSeconds / 60)
        : "Not tracked yet",
      sub: time?.available ? "Measured sessions only" : "No measured sessions — activity counts shown instead",
      cls: "text-primary", pct: 0, spark: false,
    },
    {
      icon: BookOpenCheck, label: "Lessons Completed",
      value: String(o?.completedLessons ?? 0),
      sub: `${o?.completedLessons ?? 0} of ${o?.enrolledLessons ?? 0} enrolled lessons`,
      cls: "text-primary", pct: lessonPct, spark: false,
    },
    {
      icon: Route, label: "Active Learning Paths",
      value: String(o?.enrollments ?? 0),
      sub: `${o?.activityInRange ?? 0} activities in selected range`,
      cls: "text-accent-purple", pct: 0, spark: false,
    },
    {
      icon: Flame, label: "Current Learning Streak",
      value: `${o?.streak.currentStreak ?? 0} days`,
      sub: `Best streak: ${o?.streak.longestStreak ?? 0} days`,
      cls: "text-warning", pct: 0, spark: false,
    },
  ];
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Learning overview">
      {metrics.map((m) => (
        <article key={m.label} className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">{m.label}</p>
            <span className="rounded-lg bg-surface-subtle p-1.5"><m.icon size={16} className={m.cls} /></span>
          </div>
          <p className="mt-2 font-display text-[26px] font-bold leading-none">{m.value}</p>
          <p className="mt-1 text-xs text-muted">{m.sub}</p>
          {m.pct ? <div className="mt-2 h-2 rounded-full bg-border"><div className="h-2 rounded-full bg-primary-filled" style={{ width: `${m.pct}%` }} /></div> : null}
        </article>
      ))}
    </section>
  );
}
