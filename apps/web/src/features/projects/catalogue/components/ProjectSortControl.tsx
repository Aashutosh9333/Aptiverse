"use client";
import { SORT_OPTIONS } from "../data/catalogue.constants";
import type { ProjectSort } from "../types/projects.types";

interface Props {
  sort: ProjectSort;
  onSortChange: (sort: ProjectSort) => void;
}

export function ProjectSortControl({ sort, onSortChange }: Props) {
  return (
    <label className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm">Sort by:
      <select value={sort} onChange={(e) => onSortChange(e.target.value as ProjectSort)} aria-label="Sort projects" className="bg-transparent font-semibold outline-none">
        {SORT_OPTIONS.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}
