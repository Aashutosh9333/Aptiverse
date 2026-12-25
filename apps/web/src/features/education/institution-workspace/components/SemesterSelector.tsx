"use client";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
export function SemesterSelector() {
  const { semester, setSemester } = useAcademicFilters();
  return (
    <label className="flex items-center gap-2 text-sm text-muted">Semester
      <select aria-label="Semester" value={semester} onChange={(e) => setSemester(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm font-medium text-ink">
        {["Semester 1", "Semester 2"].map((y) => <option key={y}>{y}</option>)}
      </select>
    </label>
  );
}
