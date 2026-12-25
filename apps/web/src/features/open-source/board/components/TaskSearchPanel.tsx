"use client";
import { LayoutGrid, List, Search, SlidersHorizontal } from "lucide-react";
import { searchFilterButtons, sourceOptions } from "../data/board.data";
import type { SourceFilter } from "../types/board.types";

export function TaskSearchPanel({ query, setQuery, source, setSource, filteredCount, grid, setGrid }: {
  query: string;
  setQuery: (query: string) => void;
  source: SourceFilter;
  setSource: (source: SourceFilter) => void;
  filteredCount: number;
  grid: boolean;
  setGrid: (grid: boolean) => void;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-wrap gap-2">
        <label className="flex min-w-0 flex-1 sm:min-w-64 items-center gap-2 rounded-[10px] border border-border bg-canvas px-3.5 py-2.5 text-sm">
          <Search size={16} className="shrink-0 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, repositories, technologies..."
            className="w-full bg-transparent outline-none placeholder:text-muted" />
        </label>
        {searchFilterButtons.map((f) => (
          <button key={f} className="rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-sm font-medium">{f}</button>
        ))}
      </div>
      <button className="mt-3 flex items-center gap-2 rounded-[10px] border border-border px-3.5 py-2 text-sm font-medium">
        <SlidersHorizontal size={15} />Advanced Filters
      </button>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-[10px] bg-surface-subtle p-1 text-sm">
          {sourceOptions.map((s) => (
            <button key={s} onClick={() => setSource(s)}
              className={`rounded-lg px-3 py-1.5 font-medium ${source === s ? "bg-surface font-semibold shadow-sm" : "text-muted"}`}>{s}</button>
          ))}
        </div>
        <span className="text-sm text-muted">{filteredCount} of 24 available opportunities · demo catalogue</span>
        <span className="ml-auto text-sm text-muted">Sort: <b className="text-ink">Recommended</b></span>
        <div className="flex rounded-[10px] border border-border p-1">
          <button aria-label="List view" onClick={() => setGrid(false)} className={`rounded-md p-1.5 ${!grid ? "bg-pill text-primary-strong" : "text-muted"}`}><List size={16} /></button>
          <button aria-label="Grid view" onClick={() => setGrid(true)} className={`rounded-md p-1.5 ${grid ? "bg-pill text-primary-strong" : "text-muted"}`}><LayoutGrid size={16} /></button>
        </div>
      </div>
    </section>
  );
}
