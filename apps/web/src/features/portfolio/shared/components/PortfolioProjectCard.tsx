import type { PortfolioProject } from "../types/portfolio.types";

export function PortfolioProjectCard({ project, onView }: {
  project: PortfolioProject; onView?: (p: PortfolioProject) => void;
}) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted">{project.meta}</span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${project.backed ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>{project.badge}</span>
      </div>
      <h3 className="mt-2 font-display font-bold">{project.title}</h3>
      {project.evidenceId ? <p className="text-xs text-muted">{project.evidenceId}</p> : null}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {project.tech.map((t) => <span key={t} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{t}</span>)}
      </div>
      <p className="mt-3 flex gap-4 text-sm font-semibold text-primary">
        <button onClick={() => onView?.(project)}>View Project</button>
        <span className="text-muted">GitHub</span>
        {project.backed ? <span>Live Demo</span> : null}
      </p>
    </article>
  );
}
