"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { ProjectDifficultyBadge } from "../components/ProjectDifficultyBadge";
import { ProjectModeBadge } from "../components/ProjectModeBadge";
import { ProjectTechnologyTags } from "../components/ProjectTechnologyTags";
import type { Project } from "../types/projects.types";
import { checkProjectPrerequisites } from "../utils/checkProjectPrerequisites";

interface Props {
  project: Project | null;
  isStarted: boolean;
  onClose: () => void;
  onStart: (project: Project) => void;
}

export function ProjectPreviewDrawer({ project: preview, isStarted, onClose, onStart }: Props) {
  if (!preview) return null;
  const prerequisites = checkProjectPrerequisites(preview);
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label={`Project preview ${preview.title}`} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-semibold text-muted">{preview.cat} · <ProjectModeBadge mode={preview.mode} /></p>
          <h2 className="mt-1 font-display text-xl font-bold">{preview.title}</h2></div>
          <button onClick={onClose} aria-label="Close preview"><X size={20} /></button>
        </div>
        <ProjectDifficultyBadge level={preview.level} className="mt-3 inline-block" />
        <p className="mt-3 text-sm leading-6 text-muted">{preview.desc}</p>
        <ProjectTechnologyTags tech={preview.tech} />
        <ul className="mt-4 space-y-2 text-sm text-muted">
          <li>Estimated time: <b className="text-ink">{preview.hours}</b></li>
          <li>Milestones: <b className="text-ink">{preview.milestones}</b></li>
          <li>Prerequisites: <b className="text-ink">{prerequisites.message}</b></li>
          <li>Review: <b className="text-ink">Engineering review available</b> — accepted work generates verified evidence.</li>
          {preview.recommendationReasons.length ? <li>Why recommended: <b className="text-ink">{preview.recommendationReasons.join(" · ")}</b> (rule-based, not AI)</li> : null}
          <li>Journey: Start → P16 Workspace → Submit → Review → Evidence → Portfolio.</li>
        </ul>
        {isStarted
          ? <Link href={`/projects/${preview.slug}`} className="mt-5 block rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white">Continue in Workspace</Link>
          : <button onClick={() => onStart(preview)} className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">Start Project</button>}
      </aside>
    </div>
  );
}
