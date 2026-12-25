"use client";
import { collapsibleFilterGroups, topicFilters, typeFilters } from "../data/resources.mock";

export function ResourceFilters({ typeFilter, setTypeFilter, onClearAll }: {
  typeFilter: string;
  setTypeFilter: (type: string) => void;
  onClearAll: () => void;
}) {
  return (
    <aside className="rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-24">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold">Filters</h2>
        <button onClick={onClearAll} className="text-sm font-semibold text-primary">Clear All</button>
      </div>
      <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-muted">Resource Type</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {typeFilters.map((t) => (
          <li key={t}>
            <label className="flex cursor-pointer items-center gap-2.5">
              <input type="radio" name="rtype" checked={typeFilter === t} onChange={() => setTypeFilter(t)} className="h-4 w-4 accent-[#4A58E8]" />
              <span className={typeFilter === t ? "font-semibold" : "text-muted"}>{t}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-muted">Topics</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {topicFilters.map((t) => (
          <li key={t}>
            <label className="flex cursor-pointer items-center gap-2.5">
              <input type="checkbox" className="h-4 w-4 accent-[#4A58E8]" />
              <span className="text-muted">{t}</span>
            </label>
          </li>
        ))}
      </ul>
      {collapsibleFilterGroups.map((g) => (
        <button key={g} className="mt-4 flex w-full items-center justify-between border-t border-border pt-3.5 text-sm font-semibold">
          {g}<span className="text-muted">▾</span>
        </button>
      ))}
    </aside>
  );
}
