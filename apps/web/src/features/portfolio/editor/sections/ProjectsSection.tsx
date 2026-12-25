"use client";
import { PortfolioProjectCard } from "../components/PortfolioProjectCard";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-E Featured Projects
export function ProjectsSection() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  return (
    <div>
      <ul className="space-y-2">
        {draft.data.projects.map((p) => (
          <PortfolioProjectCard
            key={p.id}
            project={p}
            variant="editor"
            onToggleFeatured={(project) =>
              void draft.run(
                () => portfolioApi.patchProject(project.id, { featured: !project.featured }),
                project.featured ? `Unfeatured ${project.title}.` : `Featured ${project.title}.`,
              )
            }
            onEdit={draft.startEditProject}
          />
        ))}
        {draft.data.projects.length === 0 ? (
          <li className="text-sm text-muted">No projects yet. Import an Aptiverse project or add an external (self-reported) one.</li>
        ) : null}
      </ul>
      <button onClick={() => draft.setDrawer("projects")} className="mt-3 text-sm font-semibold text-primary">
        Import Projects
      </button>
    </div>
  );
}
