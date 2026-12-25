"use client";
import { Search } from "lucide-react";

interface Props {
  query: string;
  onQueryChange: (query: string) => void;
}

export function ProjectSearch({ query, onQueryChange }: Props) {
  return (
    <label className="flex min-w-56 flex-1 items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2.5">
      <Search size={16} className="text-muted" />
      <input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder="Search by project, technology or skill…" aria-label="Search projects" className="w-full bg-transparent text-sm outline-none" />
    </label>
  );
}
