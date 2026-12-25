import Link from "next/link";
import type { PortfolioProject } from "../../shared/types/portfolio.types";
import { PortfolioSectionRenderer } from "../../shared/components/PortfolioSectionRenderer";
import { PublicProjectCard } from "../components/PublicProjectCard";

export function FeaturedProjectsSection({ projects, onViewProject }: {
  projects: PortfolioProject[]; onViewProject: (p: PortfolioProject) => void;
}) {
  return (
    <PortfolioSectionRenderer sectionKey="projects" title="Featured Projects"
      action={<Link href="/projects" className="text-sm font-semibold text-primary">View All Projects →</Link>}>
      <div className="grid gap-3 md:grid-cols-2">
        {projects.map((p) => <PublicProjectCard key={p.title} project={p} onView={onViewProject} />)}
      </div>
    </PortfolioSectionRenderer>
  );
}
