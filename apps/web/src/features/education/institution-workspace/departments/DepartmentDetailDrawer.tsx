"use client";
import { DrawerShell, ProgressBar } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
export function DepartmentDetailDrawer() {
  const id = useInstitutionStore((s) => s.selectedDepartmentId);
  const department = useInstitutionStore((s) => s.departments.find((x) => x.id === id));
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const { cohorts } = useCohorts();
  if (!department) return null;
  const mine = cohorts.filter((c) => c.departmentId === department.id);
  return (
    <DrawerShell title="Department Details" onClose={closeDrawer}>
      <p className="text-xs font-bold uppercase tracking-wide text-muted">{department.code}</p>
      <h3 className="font-display text-xl font-bold text-ink">{department.name}</h3>
      <dl className="mt-4 space-y-3 text-sm">
        {[["Department head", department.head], ["Students", String(department.students)], ["Active cohorts", String(department.activeCohorts)], ["Projects completed", String(department.projectsCompleted)], ["Valid evidence", String(department.validEvidence)]].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-border pb-2"><dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-4"><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Learning completion</p><ProgressBar value={department.learningCompletion} /></div>
      <h4 className="mt-6 font-display font-bold text-ink">Cohorts</h4>
      {mine.length === 0 ? <p className="mt-2 text-sm text-muted">No cohorts in this department.</p> : (
        <ul className="mt-2 space-y-2">{mine.map((c) => <li key={c.id} className="rounded-xl bg-surface-subtle p-3 text-sm"><span className="font-semibold text-ink">{c.name}</span><span className="block text-muted">{c.students} students · {c.completion}% complete</span></li>)}</ul>
      )}
    </DrawerShell>
  );
}
