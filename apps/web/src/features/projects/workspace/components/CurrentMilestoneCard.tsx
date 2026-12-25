import { Plus } from "lucide-react";
import { MilestoneTaskChecklist } from "./MilestoneTaskChecklist";
import type { Milestone, MilestoneTask } from "../types/workspace.types";

export interface CurrentMilestoneCardProps {
  milestone: Milestone;
  totalMilestones: number;
  tasks: MilestoneTask[];
  coachSuggestion?: string;
  locked?: boolean;
  onToggleTask: (index: number) => void;
  onViewMilestone: () => void;
  onOpenRequirements: () => void;
  onMarkComplete: () => void;
  onAddTask: () => void;
}

export function CurrentMilestoneCard({
  milestone, totalMilestones, tasks, coachSuggestion, locked, onToggleTask,
  onViewMilestone, onOpenRequirements, onMarkComplete, onAddTask,
}: CurrentMilestoneCardProps) {
  const required = tasks.filter((t) => !t.custom);
  const allDone = required.length > 0 && required.every((t) => t.done);
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className="rounded-full bg-pill px-2.5 py-1 text-primary-strong">Current Milestone</span>
        <span className="text-muted">Milestone {String(milestone.n).padStart(2, "0")} of {totalMilestones}</span>
        <span className="ml-auto rounded-full bg-pill px-2.5 py-1 text-primary-strong">● {milestone.status}</span>
      </div>
      <h2 className="mt-3 font-display text-xl font-bold">{milestone.title}</h2>
      <p className="mt-1 text-sm text-muted">{milestone.description}</p>
      <MilestoneTaskChecklist tasks={tasks} disabled={locked} onToggleTask={onToggleTask} />
      {coachSuggestion ? <p className="mt-4 rounded-xl bg-pill/60 p-3 text-sm"><b>Coach (simulation — not AI):</b> {coachSuggestion}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={onViewMilestone} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">View Milestone</button>
        <button onClick={onOpenRequirements} className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">Open Requirements</button>
        <button disabled={allDone || locked}
          onClick={onMarkComplete}
          className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold disabled:opacity-50">{allDone ? "Milestone Complete" : "Mark Milestone Complete"}</button>
        <button onClick={onAddTask} className="flex items-center gap-1 rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold"><Plus size={15} /> Add Task</button>
      </div>
    </article>
  );
}
