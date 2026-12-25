"use client";
import { Search } from "lucide-react";
export function ResearchNotesSearch({ query, onChange }: { query: string; onChange: (q: string) => void }) {
  return (
    <label className="relative block">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input value={query} onChange={(e) => onChange(e.target.value)} placeholder="Search your research notes…"
        className="w-full rounded-[10px] border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary" />
    </label>
  );
}
