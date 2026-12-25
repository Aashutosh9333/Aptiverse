import { ArchitectureOverview } from "../components/ArchitectureOverview";
import { CurrentMilestoneCard, type CurrentMilestoneCardProps } from "../components/CurrentMilestoneCard";
import { MilestoneTimeline } from "../components/MilestoneTimeline";
import { ProjectActivityTimeline } from "../components/ProjectActivityTimeline";
import { RequirementsSummary } from "../components/RequirementsSummary";
import type { ActivityItem, ArchitectureFact, ArchitectureLayer, Milestone } from "../types/workspace.types";

export interface OverviewTabProps extends CurrentMilestoneCardProps {
  milestones: Milestone[];
  onSelectMilestone: (title: string) => void;
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  onViewAllRequirements: () => void;
  architectureLayers: ArchitectureLayer[];
  architectureFacts: ArchitectureFact[];
  onViewArchitecture: () => void;
  onEditArchitecture: () => void;
  activity: ActivityItem[];
}

export function OverviewTab(props: OverviewTabProps) {
  const {
    milestones, onSelectMilestone, functionalRequirements, nonFunctionalRequirements,
    onViewAllRequirements, architectureLayers, architectureFacts,
    onViewArchitecture, onEditArchitecture, activity, ...currentMilestone
  } = props;
  return (
    <>
      <CurrentMilestoneCard {...currentMilestone} />
      <MilestoneTimeline milestones={milestones} onSelectMilestone={onSelectMilestone} />
      <RequirementsSummary
        functionalRequirements={functionalRequirements}
        nonFunctionalRequirements={nonFunctionalRequirements}
        onViewAllRequirements={onViewAllRequirements}
      />
      <ArchitectureOverview
        layers={architectureLayers}
        facts={architectureFacts}
        onViewArchitecture={onViewArchitecture}
        onEditArchitecture={onEditArchitecture}
      />
      <ProjectActivityTimeline activity={activity} />
    </>
  );
}
