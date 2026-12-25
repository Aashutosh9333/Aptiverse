import { ArchitectureOverview, type ArchitectureOverviewProps } from "../components/ArchitectureOverview";

export type ArchitectureTabProps = ArchitectureOverviewProps;

export function ArchitectureTab(props: ArchitectureTabProps) {
  return <ArchitectureOverview {...props} />;
}
