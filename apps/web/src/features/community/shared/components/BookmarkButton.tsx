"use client";
import { Bookmark } from "lucide-react";
export function BookmarkButton({ active, onToggle, withLabel }: { active: boolean; onToggle: () => void; withLabel?: boolean }) {
  return (
    <button onClick={onToggle} aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-medium transition ${active ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`}>
      <Bookmark size={16} aria-hidden fill={active ? "currentColor" : "none"} />{withLabel ? (active ? "Saved" : "Bookmark") : null}
    </button>
  );
}
