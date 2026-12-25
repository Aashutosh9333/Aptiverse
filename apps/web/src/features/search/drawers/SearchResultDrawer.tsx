"use client";
import Link from "next/link";
import { X } from "lucide-react";
import type { SearchResult } from "../types/search.types";
interface Props { result: SearchResult | null; saved: boolean; onToggleSaved: (r: SearchResult) => void; onClose: () => void }
export function SearchResultDrawer({ result: r, saved, onToggleSaved, onClose }: Props) {
  if (!r) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label={`Preview ${r.title}`} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-semibold text-muted">{r.kind} · {r.source}</p>
          <h2 className="mt-1 font-display text-xl font-bold">{r.title}</h2></div>
          <button onClick={onClose} aria-label="Close preview"><X size={20} /></button>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted">{r.desc}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.meta.map((m) => <span key={m} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{m}</span>)}
          {r.tech.map((t) => <span key={t} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{t}</span>)}
        </div>
        {r.enrolled ? <p className="mt-3 text-sm font-semibold text-primary-strong">You are enrolled in this path</p> : null}
        <Link href={r.href} className="mt-5 block rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white">{r.action}</Link>
        <button onClick={() => onToggleSaved(r)} aria-pressed={saved}
          className="mt-2 w-full rounded-[10px] border border-border py-3 font-semibold">{saved ? "Saved ✓" : r.type === "resource" ? "Save to Library" : "Bookmark (this device)"}</button>
      </aside>
    </div>
  );
}
