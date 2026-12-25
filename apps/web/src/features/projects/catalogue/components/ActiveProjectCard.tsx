"use client";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import type { ActiveProject } from "../types/projects.types";
import { calculateProjectProgress } from "../utils/calculateProjectProgress";
import { ProjectDifficultyBadge } from "./ProjectDifficultyBadge";
import { ProjectProgressBar } from "./ProjectProgressBar";

interface Props {
  active: ActiveProject;
  onArchive: (id: string) => void;
}

export function ActiveProjectCard({ active: a, onArchive }: Props) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display font-bold">{a.title}</h3>
        <ProjectDifficultyBadge level={a.level} />
      </div>
      <p className="mt-1 text-xs text-muted">{a.tech}</p>
      <div className="mt-3 flex justify-between text-sm"><span>{a.done} of {a.total} milestones completed</span><b>{calculateProjectProgress(a.done, a.total)}%</b></div>
      <ProjectProgressBar done={a.done} total={a.total} />
      <p className="mt-3 flex justify-between text-sm text-muted"><span>Current: <b className="text-ink">{a.current}</b></span><span>Last activity: {a.last}</span></p>
      <div className="mt-4 flex items-center justify-between">
        <Link href={`/projects/${a.slug}`} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Continue Project</Link>
        <button aria-label={`Archive ${a.title}`} onClick={() => onArchive(a.id)} className="text-muted"><MoreHorizontal size={18} /></button>
      </div>
    </article>
  );
}
