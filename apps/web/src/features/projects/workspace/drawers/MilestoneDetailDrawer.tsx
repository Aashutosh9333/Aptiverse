import { X } from "lucide-react";
import type { Milestone } from "../types/workspace.types";

export interface MilestoneDetailDrawerProps {
  milestone: Milestone;
  totalMilestones: number;
  onClose: () => void;
}

export function MilestoneDetailDrawer({ milestone, totalMilestones, onClose }: MilestoneDetailDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label={milestone.title} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{milestone.title}</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <div className="mt-3 space-y-2 text-sm text-muted">
          <p>Milestone {String(milestone.n).padStart(2, "0")} of {totalMilestones} · {milestone.status}</p>
          <p>{milestone.description}</p>
          <p>Required tasks: {milestone.tasks} · Estimated {milestone.time}</p>
          <p>Complete all required checklist tasks, keep the repository connected, and document decisions in project notes.</p>
        </div>
      </aside>
    </div>
  );
}
