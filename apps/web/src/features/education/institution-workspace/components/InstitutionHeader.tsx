"use client";
import { Search } from "lucide-react";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
import { AcademicYearSelector } from "./AcademicYearSelector";
import { SemesterSelector } from "./SemesterSelector";
export function InstitutionHeader() {
  const { search, setSearch } = useAcademicFilters();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students, cohorts, departments…" aria-label="Search institution"
          className="w-full rounded-[10px] border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary" />
      </label>
      <AcademicYearSelector />
      <SemesterSelector />
    </div>
  );
}
