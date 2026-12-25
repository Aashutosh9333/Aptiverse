"use client";
import { Avatar, DrawerShell, ProgressBar } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
export function InstructorDetailDrawer() {
  const id = useInstitutionStore((s) => s.selectedInstructorId);
  const instructor = useInstitutionStore((s) => s.instructors.find((x) => x.id === id));
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const { byId } = useDepartments(); const { cohorts } = useCohorts();
  if (!instructor) return null;
  const mine = cohorts.filter((c) => c.instructor === instructor.name);
  return (
    <DrawerShell title="Instructor Details" onClose={closeDrawer}>
      <div className="flex items-center gap-3"><Avatar name={instructor.name} /><div><p className="font-display text-lg font-bold text-ink">{instructor.name}</p><p className="text-sm text-muted">{instructor.title} · {byId(instructor.departmentId)?.name}</p></div></div>
      <dl className="mt-5 space-y-3 text-sm">
        {[["Email", instructor.email], ["Cohorts taught", String(instructor.cohorts)], ["Students", String(instructor.students)], ["Reviews pending", String(instructor.reviewsPending)], ["Reviews completed", String(instructor.reviewsDone)]].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-border pb-2"><dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>
        ))}
      </dl>
      <h3 className="mt-6 font-display font-bold text-ink">Assigned cohorts</h3>
      {mine.length === 0 ? <p className="mt-2 text-sm text-muted">No cohorts assigned.</p> : (
        <ul className="mt-2 space-y-3">{mine.map((c) => <li key={c.id} className="rounded-xl bg-surface-subtle p-3"><p className="text-sm font-semibold text-ink">{c.name}</p><div className="mt-2"><ProgressBar value={c.completion} /></div></li>)}</ul>
      )}
    </DrawerShell>
  );
}
