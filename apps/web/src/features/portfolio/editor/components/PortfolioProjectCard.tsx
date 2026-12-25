"use client";
import Link from "next/link";
import type { EditorProject } from "../types/portfolio.types";

function ProjectBadge({ project }: { project: EditorProject }) {
  const verified = project.status === "verified";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${verified ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>
      {project.badge}
    </span>
  );
}

// One project row (editor feature toggle + edit / preview view link).
// Verified vs in-progress vs self-reported is server-derived, never editable.
export function PortfolioProjectCard({
  project,
  variant = "preview",
  onToggleFeatured,
  onEdit,
}: {
  project: EditorProject;
  variant?: "editor" | "preview";
  onToggleFeatured?: (project: EditorProject) => void;
  onEdit?: (id: string) => void;
}) {
  if (variant === "editor") {
    return (
      <li className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 text-sm">
        <input
          type="checkbox"
          checked={project.featured}
          aria-label={`Feature ${project.title}`}
          onChange={() => onToggleFeatured?.(project)}
          className="h-4 w-4 accent-[#4A58E8]"
        />
        <span className="flex-1">
          <b>{project.title}</b>
          <span className="block text-xs text-muted">{project.tech.join(" · ")}</span>
        </span>
        <ProjectBadge project={project} />
        <button onClick={() => onEdit?.(project.id)} className="text-sm font-semibold text-primary">
          Edit
        </button>
      </li>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
      <div>
        <p className="text-sm font-semibold">{project.title}</p>
        <p className="text-xs text-muted">{project.tech.join(" · ")}</p>
        <span className="mt-1 inline-block">
          <ProjectBadge project={project} />
        </span>
      </div>
      <Link href="/projects" className="whitespace-nowrap text-sm font-semibold text-primary">
        View Project
      </Link>
    </div>
  );
}
