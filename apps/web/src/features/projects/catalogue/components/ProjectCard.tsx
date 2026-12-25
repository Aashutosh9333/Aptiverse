"use client";
import { Bookmark, CheckCircle2, Sparkles } from "lucide-react";
import type { Project } from "../types/projects.types";
import { ProjectDifficultyBadge } from "./ProjectDifficultyBadge";
import { ProjectModeBadge } from "./ProjectModeBadge";
import { ProjectTechnologyTags } from "./ProjectTechnologyTags";

export interface ProjectCardProps {
  project: Project;
  saved: boolean;
  onToggleSave: (id: string) => void;
  onPreview: (project: Project) => void;
}

export function ProjectCard({ project: p, saved, onToggleSave, onPreview }: ProjectCardProps) {
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{p.cat}</span>
        <span className="flex items-center gap-2">
          <ProjectDifficultyBadge level={p.level} />
          <button aria-label={saved ? "Saved project" : "Save project"} aria-pressed={saved}
            onClick={() => onToggleSave(p.id)}
            className={saved ? "text-primary" : "text-muted"}><Bookmark size={17} /></button>
        </span>
      </div>
      {p.recommended ? <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-accent-purple"><Sparkles size={13} /> {p.recommendationReasons[0] ?? "Recommended for you"}</p> : null}
      {p.enrolled ? <p className="mt-2 text-xs font-semibold text-success">Enrolled{p.progressPct !== null ? ` · ${p.progressPct}% of required tasks done` : ""}</p> : null}
      <h3 className="mt-2 font-display font-bold">{p.title}</h3>
      <p className="mt-1 flex-1 text-sm text-muted">{p.desc}</p>
      <ProjectTechnologyTags tech={p.tech} />
      <p className="mt-3 flex justify-between border-t border-border pt-3 text-xs text-muted"><span>{p.hours} · {p.milestones} milestones</span><ProjectModeBadge mode={p.mode} /></p>
      <div className="mt-3 flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs font-semibold text-success"><CheckCircle2 size={14} /> Review available</span>
        <button onClick={() => onPreview(p)} className="rounded-[10px] border border-border px-4 py-2 text-sm font-semibold">View Project</button>
      </div>
    </article>
  );
}
