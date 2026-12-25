"use client";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
export function AcademicYearSelector() {
  const { academicYear, setAcademicYear } = useAcademicFilters();
  return (
    <label className="flex items-center gap-2 text-sm text-muted">Academic year
      <select aria-label="Academic year" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm font-medium text-ink">
        {["2025–2026", "2026–2027", "2027–2028"].map((y) => <option key={y}>{y}</option>)}
      </select>
    </label>
  );
}
