import Link from "next/link";
import { ArrowLeft, Github, Send, Settings } from "lucide-react";
import type { ProjectMeta } from "../types/workspace.types";

export interface ProjectWorkspaceHeaderProps {
  project: ProjectMeta;
  primaryLabel: string;
  onViewRepository: () => void;
  onOpenSettings: () => void;
  onSubmit: () => void;
}

export function ProjectWorkspaceHeader({
  project, primaryLabel, onViewRepository, onOpenSettings, onSubmit,
}: ProjectWorkspaceHeaderProps) {
  return (
    <>
      <Link href="/projects" className="flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={15} /> Back to My Projects</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-1.5 text-xs font-medium text-muted">
            {[project.slug, project.category, project.level, project.kind].map((b) => <span key={b} className="rounded-full bg-surface-subtle px-2.5 py-1">{b}</span>)}
            <span className="rounded-full bg-pill px-2.5 py-1 font-semibold text-primary-strong">● {project.status}</span>
            {project.verified ? <span className="rounded-full bg-success-soft px-2.5 py-1 font-semibold text-success-strong">Verified evidence</span> : null}
          </div>
          <h1 className="mt-2 font-display text-[28px] font-bold leading-tight">{project.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{project.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {project.techStack.map((t) => <span key={t} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{t}</span>)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onViewRepository} className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"><Github size={16} /> View Repository</button>
          <button onClick={onOpenSettings} className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"><Settings size={16} /> Project Settings</button>
          <button onClick={onSubmit} className="flex items-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white"><Send size={15} /> {primaryLabel}</button>
        </div>
      </div>
    </>
  );
}
