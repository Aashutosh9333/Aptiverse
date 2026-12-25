"use client";
import { Avatar, Card, ProgressBar, StatusBadge } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
import type { Student } from "../types/institution.types";
export function StudentCard({ student }: { student: Student }) {
  const { byId } = useDepartments(); const { cohorts } = useCohorts();
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <Card className="!p-4">
      <div className="flex items-center gap-3"><Avatar name={student.name} /><div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink">{student.name}</p><p className="truncate text-xs text-muted">{byId(student.departmentId)?.code} · {student.year}</p></div><StatusBadge status={student.status} /></div>
      <p className="mt-2 truncate text-xs text-muted">{cohorts.find((c) => c.id === student.cohortId)?.name}</p>
      <div className="mt-3"><ProgressBar value={student.completion} label="Learning completion" /></div>
      <button onClick={() => openDrawer("student-detail", student.id)} className="mt-3 text-sm font-medium text-primary hover:underline">View details</button>
    </Card>
  );
}
