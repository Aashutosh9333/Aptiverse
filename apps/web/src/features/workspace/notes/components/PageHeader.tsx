"use client";
import { useState } from "react";
import { ChevronRight, Download, Share2, Star } from "lucide-react";
import type { EditorMode } from "../types/notes.types";
export function PageHeader({ active, saved, mode, onMode }: { active: string; saved: boolean; mode: EditorMode; onMode: (m: EditorMode) => void }) {
  // B18: Favorite/Share/Export were handler-less. Favorite toggles locally,
  // Share copies this page's link, Export is disabled until it exists.
  const [favorite, setFavorite] = useState(false);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
              <p className="text-sm text-muted">JavaScript <ChevronRight size={14} className="inline" /> <b className="text-ink">{active}</b></p>
              <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-strong">{saved ? "✓ All changes saved" : "Saving…"}</span>
              <div className="ml-auto flex items-center gap-2">
                <div className="flex rounded-lg bg-surface-subtle p-0.5 text-sm">
                  {(["Rich Text", "Markdown", "Preview"] as const).map((m) => (
                    <button key={m} onClick={() => onMode(m)} className={`rounded-md px-3 py-1 font-medium ${mode === m ? "bg-surface font-semibold shadow-sm" : "text-muted"}`}>{m}</button>
                  ))}
                </div>
                <button type="button" aria-label="Favorite" aria-pressed={favorite} onClick={() => setFavorite((v) => !v)} className={`rounded-lg p-2 hover:bg-surface-subtle ${favorite ? "text-warning" : "text-muted"}`}><Star size={17} fill={favorite ? "currentColor" : "none"} /></button>
                <button type="button" aria-label={copied ? "Link copied" : "Share (copy link)"} title={copied ? "Link copied" : "Copy link"} onClick={share} className="rounded-lg p-2 text-muted hover:bg-surface-subtle"><Share2 size={17} /></button>
                <button type="button" disabled aria-label="Export (not available yet)" title="Export is not available yet" className="rounded-lg p-2 text-muted opacity-60"><Download size={17} /></button>
              </div>
            </div>
  );
}
