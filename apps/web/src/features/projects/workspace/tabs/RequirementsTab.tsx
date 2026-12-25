import { RequirementsSummary, type RequirementsSummaryProps } from "../components/RequirementsSummary";

export type RequirementsTabProps = RequirementsSummaryProps;

export function RequirementsTab(props: RequirementsTabProps) {
  return <RequirementsSummary {...props} />;
}
