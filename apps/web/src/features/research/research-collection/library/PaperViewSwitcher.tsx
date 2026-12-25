"use client";
import { LayoutGrid, List } from "lucide-react";
import { useResearchStore } from "../../store/research-ui.store";
export function PaperViewSwitcher() {
  const listView = useResearchStore((s) => s.listView);
  const setListView = useResearchStore((s) => s.setListView);
  const cls = (active: boolean) => `rounded-lg p-2 ${active ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`;
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Paper view">
      <button type="button" aria-label="List view" aria-pressed={listView === "list"} onClick={() => setListView("list")} className={cls(listView === "list")}>
        <List aria-hidden className="h-4 w-4" /></button>
      <button type="button" aria-label="Grid view" aria-pressed={listView === "grid"} onClick={() => setListView("grid")} className={cls(listView === "grid")}>
        <LayoutGrid aria-hidden className="h-4 w-4" /></button>
    </div>
  );
}
