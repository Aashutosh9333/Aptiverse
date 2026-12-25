"use client";
import { ExternalLink, X } from "lucide-react";
import type { Resource } from "../types/resource.types";

export function ResourcePreviewDrawer({ r, saved, onClose, onToggleSaved }: {
  r: Resource; saved: boolean; onClose: () => void; onToggleSaved: (title: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label={`Resource preview ${r.title}`} onClick={onClose}>
      <aside className="h-full w-full max-w-[520px] overflow-y-auto bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-surface-subtle font-display font-bold">{r.initials}</span>
          <button aria-label="Close preview" onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-surface-subtle"><X size={19} /></button>
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold">{r.title}</h2>
        <p className="mt-1 text-sm text-muted">{r.source} · {r.type}</p>
        <p className="mt-4 leading-relaxed text-muted">{r.desc}</p>
        <dl className="mt-6 space-y-3 text-sm">
          {[["Difficulty", r.level], ["Access", r.access], ["Language", "English"], ["Topics", r.tags.join(", ")], ["Review status", "Curated catalogue entry"], ["License", "See original source"]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-border pb-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-4 break-all text-xs text-muted">{r.url}</p>
        <a href={r.url} target="_blank" rel="noreferrer"
          className="mt-6 flex items-center justify-center gap-2 rounded-[10px] bg-primary-filled py-3 text-sm font-semibold text-white hover:bg-primary-strong">
          Open Original Resource <ExternalLink size={16} />
        </a>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={() => onToggleSaved(r.title)} className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">
            {saved ? "Saved ✓" : "Save Resource"}
          </button>
          <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">Add to Collection</button>
          <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">Add Personal Note</button>
          <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">Mark In Progress</button>
        </div>
        <button className="mt-4 text-sm font-medium text-muted hover:text-error">Report broken link</button>
      </aside>
    </div>
  );
}
