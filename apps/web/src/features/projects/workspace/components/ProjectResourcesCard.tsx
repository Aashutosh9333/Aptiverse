import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { ProjectResource } from "../types/workspace.types";

export interface ProjectResourcesCardProps {
  resources: ProjectResource[];
}

export function ProjectResourcesCard({ resources }: ProjectResourcesCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Helpful Resources</h2>
      {resources.length === 0 ? <p className="mt-3 text-sm text-muted">No curated resources for this project yet.</p> : null}
      <ul className="mt-3 space-y-2">{resources.map((r) => (
        <li key={r.id}>
          {r.url ? (
            <a href={r.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm hover:border-primary">
              <span><b>{r.t}</b><span className="block text-xs text-muted">{r.s}</span></span><ExternalLink size={15} className="text-muted" /></a>
          ) : (
            <Link href="/library" className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm hover:border-primary">
              <span><b>{r.t}</b><span className="block text-xs text-muted">{r.s}</span></span><ExternalLink size={15} className="text-muted" /></Link>
          )}
        </li>
      ))}</ul>
    </article>
  );
}
