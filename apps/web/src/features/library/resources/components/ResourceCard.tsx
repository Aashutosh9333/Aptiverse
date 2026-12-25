"use client";
import { Bookmark, ExternalLink } from "lucide-react";
import type { Resource } from "../types/resource.types";
import { typeTone } from "../utils/resourceTone";

export function ResourceCard({ r, grid, saved, onToggleSaved, onPreview }: {
  r: Resource; grid: boolean; saved: boolean;
  onToggleSaved: (title: string) => void; onPreview: (r: Resource) => void;
}) {
  return (
    <article className={`rounded-2xl border border-border bg-surface p-5 ${grid ? "flex flex-col" : "flex flex-wrap items-center gap-4"}`}>
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-subtle text-xs font-bold">{r.initials}</span>
        <span className="text-sm font-medium text-muted">{r.source}</span>
        <button aria-label={`Save ${r.title}`} onClick={() => onToggleSaved(r.title)} className="ml-auto text-muted hover:text-primary">
          <Bookmark size={17} className={saved ? "fill-primary text-primary" : ""} />
        </button>
      </div>
      <span className={`mt-3.5 w-fit rounded-full px-2.5 py-1 text-[11px] font-bold ${typeTone(r.type)}`}>{r.type}</span>
      <button onClick={() => onPreview(r)} className="mt-2.5 text-left font-display text-[17px] font-bold leading-snug hover:text-primary">{r.title}</button>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{r.desc}</p>
      <p className="mt-3 text-xs text-muted">{r.level} · <span className="font-semibold text-success-strong">{r.access}</span></p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-3.5">
        {r.tags.map((t) => <span key={t} className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted">{t}</span>)}
        <a href={r.url} target="_blank" rel="noreferrer" className="ml-auto flex items-center gap-1 text-sm font-semibold text-primary">
          Open Resource <ExternalLink size={14} />
        </a>
      </div>
    </article>
  );
}
