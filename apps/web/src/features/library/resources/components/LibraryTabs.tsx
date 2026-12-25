"use client";
import { tabs } from "../data/resources.mock";

export function LibraryTabs({ tab, setTab }: { tab: string; setTab: (tab: string) => void }) {
  return (
    <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button key={t} onClick={() => setTab(t)}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>{t}</button>
      ))}
    </div>
  );
}
