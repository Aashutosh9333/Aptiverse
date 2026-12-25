import Link from "next/link";
import { X } from "lucide-react";
import type { PortfolioProject } from "../../shared/types/portfolio.types";

export function PublicProjectDetailDrawer({ project, onClose }: {
  project: PortfolioProject | null; onClose: () => void;
}) {
  if (!project) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true"
      aria-label={`Project details ${project.title}`} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-semibold text-muted">{project.meta}</p>
          <h2 className="mt-1 font-display text-xl font-bold">{project.title}</h2></div>
          <button onClick={onClose} aria-label="Close project details"><X size={20} /></button>
        </div>
        <span className={`mt-3 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${project.backed ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>{project.badge}</span>
        <p className="mt-3 text-sm leading-6 text-muted">{project.desc}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {project.tech.map((t) => <span key={t} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{t}</span>)}
        </div>
        {project.evidenceId ? (
          <Link href={`/evidence/${project.evidenceId}`} className="mt-5 block rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white">
            View Evidence {project.evidenceId}
          </Link>
        ) : null}
        <Link href="/projects" className="mt-2 block rounded-[10px] border border-border py-3 text-center font-semibold">Open Project</Link>
      </aside>
    </div>
  );
}
