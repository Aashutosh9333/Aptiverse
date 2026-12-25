"use client";
import { Download } from "lucide-react";
import { Btn, Card, ProgressBar, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
import { downloadCsv } from "../utils/institution-utils";
export function DepartmentPerformance() {
  const { departments } = useDepartments();
  const { departmentId, setDepartmentId } = useAcademicFilters();
  const setView = useInstitutionStore((s) => s.setView);
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const rows = departmentId === "all" ? departments : departments.filter((d) => d.id === departmentId);
  const exportCsv = () => downloadCsv("department-performance.csv", [["Department", "Students", "Active Cohorts", "Learning Completion %", "Projects Completed", "Valid Evidence"], ...rows.map((d) => [d.name, d.students, d.activeCohorts, d.learningCompletion, d.projectsCompleted, d.validEvidence])]);
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="font-display text-lg font-bold text-ink">Department Performance</h2><p className="text-sm text-muted">Compare learning and engineering activity across departments.</p></div>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => setView("departments")}>View All Departments</Btn>
          <select aria-label="Department filter" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink">
            <option value="all">Department filter</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <Btn onClick={exportCsv}><Download className="h-4 w-4" />Export</Btn>
        </div>
      </div>
      <div className="mt-4">
        <TableWrap>
          <thead><tr>{["Department", "Students", "Active Cohorts", "Learning Completion", "Projects Completed", "Valid Evidence", "Actions"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id}>
                <td className={`${tdCls} font-medium`}>{d.name}</td><td className={tdCls}>{d.students}</td><td className={tdCls}>{d.activeCohorts}</td>
                <td className={tdCls}><ProgressBar value={d.learningCompletion} label={`${d.name} completion`} /></td>
                <td className={tdCls}>{d.projectsCompleted}</td><td className={tdCls}>{d.validEvidence}</td>
                <td className={tdCls}><button onClick={() => openDrawer("department-detail", d.id)} className="font-medium text-primary hover:underline">View</button></td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </div>
    </Card>
  );
}
