import type { PortfolioProject } from "../../shared/types/portfolio.types";
import { PortfolioProjectCard } from "../../shared/components/PortfolioProjectCard";
export function PublicProjectCard({ project, onView }: {
  project: PortfolioProject; onView: (p: PortfolioProject) => void;
}) {
  return <PortfolioProjectCard project={project} onView={onView} />;
}
