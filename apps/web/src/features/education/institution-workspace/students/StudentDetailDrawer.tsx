"use client";
import { Avatar, DrawerShell, ProgressBar, StatusBadge } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
import { StudentMembershipActions } from "./StudentMembershipActions";
export function StudentDetailDrawer() {
  const id = useInstitutionStore((s) => s.selectedStudentId);
  const student = useInstitutionStore((s) => s.students.find((x) => x.id === id));
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const { byId } = useDepartments(); const { cohorts } = useCohorts();
  if (!student) return null;
  const rows: [string, string][] = [
    ["Email", student.email], ["Department", byId(student.departmentId)?.name ?? "—"],
    ["Cohort", cohorts.find((c) => c.id === student.cohortId)?.name ?? "—"], ["Year", student.year],
    ["Projects completed", String(student.projects)], ["Valid evidence records", String(student.evidence)], ["Last active", student.lastActive],
  ];
  return (
    <DrawerShell title="Student Details" onClose={closeDrawer}>
      <div className="flex items-center gap-3"><Avatar name={student.name} /><div><p className="font-display text-lg font-bold text-ink">{student.name}</p><StatusBadge status={student.status} /></div></div>
      <div className="mt-5"><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Learning completion</p><ProgressBar value={student.completion} /></div>
      <dl className="mt-5 space-y-3">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-border pb-2 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-medium text-ink">{v}</dd></div>)}</dl>
      <p className="mt-4 text-xs text-muted">Student record. No ranking or leaderboard is shown — progress is reported per student, not against peers.</p>
      <div className="mt-5"><StudentMembershipActions student={student} /></div>
    </DrawerShell>
  );
}
