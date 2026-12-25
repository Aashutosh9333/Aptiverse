"use client";
import { useResearchStore } from "../../store/research-ui.store";
import type { SortMode } from "../../types/research.types";
export function PaperSort() {
  const sort = useResearchStore((s) => s.sort);
  const setSort = useResearchStore((s) => s.setSort);
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span className="hidden sm:inline">Sort:</span>
      <select value={sort} onChange={(e) => setSort(e.target.value as SortMode)} aria-label="Sort papers"
        className="rounded-[10px] border border-border bg-surface px-2.5 py-2 text-sm text-ink outline-none focus:border-primary">
        <option value="recent">Recently Added</option><option value="title">Title A–Z</option>
        <option value="year-desc">Newest first</option><option value="year-asc">Oldest first</option>
        <option value="progress">Reading progress</option>
      </select>
    </label>
  );
}
