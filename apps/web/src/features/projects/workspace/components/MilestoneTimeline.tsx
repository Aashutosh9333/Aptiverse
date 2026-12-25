import { MilestoneItem } from "./MilestoneItem";
import type { Milestone } from "../types/workspace.types";

export interface MilestoneTimelineProps {
  milestones: Milestone[];
  onSelectMilestone: (title: string) => void;
}

export function MilestoneTimeline({ milestones, onSelectMilestone }: MilestoneTimelineProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold">Development Roadmap</h2>
      <p className="text-sm text-muted">Follow the engineering lifecycle from planning to deployment.</p>
      <ul className="mt-3 divide-y divide-border">
        {milestones.map((m) => (
          <MilestoneItem key={m.n} milestone={m} onSelect={onSelectMilestone} />
        ))}
      </ul>
    </article>
  );
}
