"use client";
import { Search } from "lucide-react";
import { useResearchStore } from "../../store/research-ui.store";
export function PaperSearch() {
  const query = useResearchStore((s) => s.query);
  const setQuery = useResearchStore((s) => s.setQuery);
  return (
    <label className="relative min-w-0 flex-1">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder="Search papers, authors, DOI…"
        className="w-full rounded-[10px] border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary" />
    </label>
  );
}
