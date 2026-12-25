"use client";
import type { ProgressTab } from "../types/progress.types";
const TABS: ProgressTab[] = ["Overview", "Learning Paths", "Skills", "Activity", "Goals"];
export function ProgressTabs({ tab, onTab }: { tab: ProgressTab; onTab: (t: ProgressTab) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Progress sections">
      {TABS.map((t) => (
        <button key={t} role="tab" aria-selected={tab === t} onClick={() => onTab(t)}
          className={`whitespace-nowrap px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>{t}</button>
      ))}
    </div>
  );
}
