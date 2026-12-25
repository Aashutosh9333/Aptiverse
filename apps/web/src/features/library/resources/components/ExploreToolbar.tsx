"use client";
import { LayoutGrid, List, Search } from "lucide-react";
import { chips } from "../data/resources.mock";

export function ExploreToolbar({ filteredCount, query, setQuery, grid, setGrid, chip, setChip }: {
  filteredCount: number;
  query: string;
  setQuery: (query: string) => void;
  grid: boolean;
  setGrid: (grid: boolean) => void;
  chip: string;
  setChip: (chip: string) => void;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Explore Resources</h2>
          <p className="text-sm text-muted">Showing 1–{filteredCount} of 128 curated resources · sample catalogue</p>
        </div>
        <label className="ml-auto flex min-w-0 sm:min-w-52 items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm">
          <Search size={15} className="text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter resources..." className="w-full bg-transparent outline-none placeholder:text-muted" />
        </label>
        <span className="text-sm text-muted">Sort by: <b className="text-ink">Recommended</b></span>
        <div className="flex rounded-[10px] border border-border bg-surface p-1">
          <button aria-label="Grid view" onClick={() => setGrid(true)} className={`rounded-md p-1.5 ${grid ? "bg-pill text-primary-strong" : "text-muted"}`}><LayoutGrid size={16} /></button>
          <button aria-label="List view" onClick={() => setGrid(false)} className={`rounded-md p-1.5 ${!grid ? "bg-pill text-primary-strong" : "text-muted"}`}><List size={16} /></button>
        </div>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {chips.map((c) => (
          <button key={c} onClick={() => setChip(c)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium ${chip === c ? "bg-pill text-primary-strong" : "border border-border bg-surface text-muted hover:text-ink"}`}>{c}</button>
        ))}
      </div>
    </>
  );
}
