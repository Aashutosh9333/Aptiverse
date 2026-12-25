"use client";
import { Search, SlidersHorizontal } from "lucide-react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function CurriculumFilters() {
  const s = useCurriculumStore();
  const select = (label: string, value: string, options: string[], onChange: (v: string) => void) => (
    <label className="sr-only" key={label}>{label}
      <select aria-label={label} value={value} onChange={(e) => { onChange(e.target.value); s.set({ page: 1 }); }}
        className="rounded-lg border border-border bg-surface px-2 py-2 text-sm text-ink">
        <option value="All">{label}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
  const uniq = (vals: string[]) => [...new Set(vals)];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-56 flex-1">
        <Search size={16} className="absolute left-3 top-2.5 text-muted" />
        <input value={s.search} onChange={(e) => s.set({ search: e.target.value, page: 1 })} placeholder="Search learning paths, courses or topics…"
          className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary" />
      </label>
      {select("Status", s.statusFilter, uniq(s.paths.map((p) => p.status)), (v) => s.set({ statusFilter: v }))}
      {select("Category", s.categoryFilter, uniq(s.paths.map((p) => p.category)), (v) => s.set({ categoryFilter: v }))}
      {select("Difficulty", s.difficultyFilter, uniq(s.paths.map((p) => p.difficulty)), (v) => s.set({ difficultyFilter: v }))}
      {select("Author", s.authorFilter, uniq(s.paths.map((p) => p.author)), (v) => s.set({ authorFilter: v }))}
      <button onClick={() => s.set({ search: "", statusFilter: "All", categoryFilter: "All", difficultyFilter: "All", authorFilter: "All", page: 1 })}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
        <SlidersHorizontal size={15} /> More Filters
      </button>
    </div>
  );
}
