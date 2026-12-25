"use client";
import type { Project } from "../types/projects.types";
import { ProjectCard } from "./ProjectCard";
import { ProjectListItem } from "./ProjectListItem";

interface Props {
  projects: Project[];
  grid: boolean;
  isSaved: (project: Project) => boolean;
  onToggleSave: (project: Project) => void;
  onPreview: (project: Project) => void;
}

export function ProjectGrid({ projects, grid, isSaved, onToggleSave, onPreview }: Props) {
  if (projects.length === 0) {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
        <p className="font-display text-lg font-bold">No projects found</p>
        <p className="mt-1 text-sm text-muted">Try another tab, category or search.</p>
      </div>
    );
  }
  return (
    <div className={`mt-4 ${grid ? "grid gap-3 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}`}>
      {projects.map((p) =>
        grid ? (
          <ProjectCard key={p.id} project={p} saved={isSaved(p)} onToggleSave={() => onToggleSave(p)} onPreview={onPreview} />
        ) : (
          <ProjectListItem key={p.id} project={p} saved={isSaved(p)} onToggleSave={() => onToggleSave(p)} onPreview={onPreview} />
        ),
      )}
    </div>
  );
}
