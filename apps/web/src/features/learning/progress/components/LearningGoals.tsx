"use client";
import type { LearningGoal } from "../types/progress.types";
interface Props { goals: LearningGoal[]; onManage: () => void; onEdit: (g: LearningGoal) => void }
export function LearningGoals({ goals, onManage, onEdit }: Props) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">Active Learning Goals</h2>
        <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-semibold text-primary-strong">{goals.length} Active</span>
      </div>
      <div className="mt-4 space-y-4">
        {goals.length === 0 ? <p className="text-sm text-muted">No goals yet. Set your first learning goal.</p> : null}
        {goals.map((g) => (
          <button key={g.id} onClick={() => onEdit(g)} className="block w-full rounded-xl border border-border p-3 text-left hover:border-primary" title="Edit goal">
            <span className="flex justify-between gap-2 text-sm"><b>{g.title}</b><b>{g.pct === null ? "—" : `${g.pct}%`}</b></span>
            <span className="mt-0.5 flex justify-between text-xs text-muted"><span>{g.meta}</span><span className="font-semibold text-success-strong">{g.status}</span></span>
            <span className="mt-1.5 block h-2 rounded-full bg-border"><span className="block h-2 rounded-full bg-primary-filled" style={{ width: `${g.pct ?? 0}%` }} /></span>
          </button>
        ))}
      </div>
      <button onClick={onManage} className="mt-5 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold">Manage Goals</button>
    </article>
  );
}
