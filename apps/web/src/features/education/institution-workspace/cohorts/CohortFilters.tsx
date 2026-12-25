"use client";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
import { useDepartments } from "../hooks/useDepartments";
export function CohortFilters({ status, setStatus }: { status: string; setStatus: (v: string) => void }) {
  const { departments } = useDepartments();
  const { departmentId, setDepartmentId } = useAcademicFilters();
  const cls = "rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink";
  return (
    <div className="flex flex-wrap gap-2">
      <select aria-label="Filter cohorts by department" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={cls}>
        <option value="all">All departments</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <select aria-label="Filter cohorts by status" value={status} onChange={(e) => setStatus(e.target.value)} className={cls}>
        {["All", "Active", "Starting soon", "Completed"].map((s) => <option key={s}>{s}</option>)}
      </select>
    </div>
  );
}
