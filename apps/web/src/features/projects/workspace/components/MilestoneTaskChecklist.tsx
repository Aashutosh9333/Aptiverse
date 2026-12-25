import { calculateMilestoneProgress } from "../utils/calculateMilestoneProgress";
import type { MilestoneTask } from "../types/workspace.types";

export interface MilestoneTaskChecklistProps {
  tasks: MilestoneTask[];
  disabled?: boolean;
  onToggleTask: (index: number) => void;
}

export function MilestoneTaskChecklist({ tasks, disabled, onToggleTask }: MilestoneTaskChecklistProps) {
  const required = tasks.filter((t) => !t.custom);
  const { done, total, pct } = calculateMilestoneProgress(required);
  return (
    <>
      <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
        {tasks.map((t, i) => (
          <li key={t.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <input type="checkbox" checked={t.done} disabled={disabled} aria-label={t.label}
              onChange={() => onToggleTask(i)}
              className="h-4 w-4 accent-[#4A58E8]" />
            <span className={`flex-1 ${t.done ? "text-muted line-through" : "font-medium"}`}>{t.label}</span>
            <span className={`text-xs font-semibold ${t.done ? "text-success" : t.status === "in_progress" ? "text-primary-strong" : "text-muted"}`}>
              {t.done ? "Done" : t.status === "in_progress" ? "In Progress" : "Pending"}
            </span>
          </li>
        ))}
        {tasks.length === 0 ? <li className="px-4 py-3 text-sm text-muted">No tasks in this milestone.</li> : null}
      </ul>
      <div className="mt-3 flex justify-between text-sm text-muted"><span>{done} of {total} required tasks completed ({pct}%)</span></div>
      <div className="mt-1.5 h-2 rounded-full bg-border"><div className="h-2 rounded-full bg-primary-filled" style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }} /></div>
    </>
  );
}
