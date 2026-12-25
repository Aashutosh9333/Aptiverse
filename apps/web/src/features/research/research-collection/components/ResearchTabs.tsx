"use client";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchTab } from "../../types/research.types";
const tabs: Array<{ id: ResearchTab; label: string }> = [
  { id: "library", label: "My Library" }, { id: "discover", label: "Discover" },
  { id: "queue", label: "Reading Queue" }, { id: "collections", label: "Collections" },
  { id: "notes", label: "Research Notes" }, { id: "citations", label: "Citations" },
  { id: "shared", label: "Shared With Me" },
];
export function ResearchTabs() {
  const tab = useResearchStore((s) => s.tab);
  const setTab = useResearchStore((s) => s.setTab);
  return (
    <nav aria-label="Research sections" className="flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
          className={`whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition ${tab === t.id
            ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
