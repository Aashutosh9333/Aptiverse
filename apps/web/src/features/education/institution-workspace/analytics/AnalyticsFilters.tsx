"use client";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
import { useDepartments } from "../hooks/useDepartments";
export function AnalyticsFilters() {
  const { departments } = useDepartments();
  const { departmentId, setDepartmentId, activityRange, setActivityRange } = useAcademicFilters();
  const cls = "rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink";
  return (
    <div className="flex flex-wrap gap-2">
      <select aria-label="Analytics department" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={cls}>
        <option value="all">All departments</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <select aria-label="Analytics range" value={activityRange} onChange={(e) => setActivityRange(e.target.value)} className={cls}>
        <option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="semester">This semester</option>
      </select>
    </div>
  );
}
