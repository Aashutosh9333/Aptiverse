import { CurrentMilestoneCard, type CurrentMilestoneCardProps } from "../components/CurrentMilestoneCard";
import { MilestoneTimeline } from "../components/MilestoneTimeline";
import type { Milestone } from "../types/workspace.types";

export interface MilestonesTabProps extends CurrentMilestoneCardProps {
  milestones: Milestone[];
  onSelectMilestone: (title: string) => void;
}

export function MilestonesTab(props: MilestonesTabProps) {
  const { milestones, onSelectMilestone, ...currentMilestone } = props;
  return (
    <>
      <CurrentMilestoneCard {...currentMilestone} />
      <MilestoneTimeline milestones={milestones} onSelectMilestone={onSelectMilestone} />
    </>
  );
}
