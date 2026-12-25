"use client";
import type { ThemeChoice } from "../types/preferences.types";
export function ThemePreviewCard({ choice, active, onSelect }: { choice: ThemeChoice; active: boolean; onSelect: () => void }) {
  const dark = choice === "dark";
  return (
    <button onClick={onSelect} aria-pressed={active}
      className={`flex-1 rounded-xl border p-3 text-left transition ${active ? "border-primary ring-2 ring-primary/30" : "border-border hover:bg-surface-subtle"}`}>
      <span className={`mb-2 block h-14 overflow-hidden rounded-lg border border-border ${dark ? "bg-code-surface" : "bg-canvas"}`}>
        <span className={`block h-3 ${dark ? "bg-surface-subtle" : "bg-pill"}`} />
        <span className="mx-2 mt-2 block h-2 w-3/4 rounded bg-primary-filled" />
        <span className={`mx-2 mt-1.5 block h-2 w-1/2 rounded ${dark ? "bg-surface-subtle" : "bg-surface-subtle"}`} />
      </span>
      <span className="text-sm font-semibold capitalize text-ink">{choice}</span>
      {choice === "system" ? <span className="block text-xs text-muted">Follow device setting</span> : null}
    </button>
  );
}
