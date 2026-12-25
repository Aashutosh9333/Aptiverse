"use client";
import type { LearningGoal } from "../types/progress.types";

interface Props {
  goal: LearningGoal | null;
  weekDays: { label: string; active: boolean }[];
  onEditGoal: () => void;
}

export function WeeklyGoalCard({ goal, weekDays, onEditGoal }: Props) {
  const pct = goal?.pct ?? 0;
  const circumference = 2 * Math.PI * 52;
  return (
    <article className="rounded-2xl border border-border bg-surface p-5 text-center">
      <h2 className="text-left font-display text-lg font-bold">Learning Goal</h2>
      <div className="relative mx-auto mt-4 h-36 w-36">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className="stroke-border" />
          <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary-filled"
            strokeDasharray={`${(pct / 100) * circumference} ${circumference}`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold">{goal ? (goal.pct === null ? "—" : `${goal.pct}%`) : "0%"}</span>
        </div>
      </div>
      {goal ? (
        <>
          <p className="mt-2 text-sm font-medium">{goal.title}</p>
          <p className="text-sm text-muted">{goal.meta}</p>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">No active goal yet. Set one to track real progress here.</p>
      )}
      <p className="mt-3 text-left text-xs text-muted">Active days this week</p>
      <div className="mt-1.5 flex justify-between gap-1" aria-label="Active days this week">
        {weekDays.map((d, i) => (
          <span key={i} title={`${d.label}: ${d.active ? "active" : "no activity"}`} className={`flex h-8 flex-1 items-center justify-center rounded-lg text-xs font-bold ${d.active ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted"}`}>{d.label[0]}</span>
        ))}
      </div>
      <button onClick={onEditGoal} className="mt-4 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold">
        {goal ? "Manage Goals" : "Set a Goal"}
      </button>
    </article>
  );
}
