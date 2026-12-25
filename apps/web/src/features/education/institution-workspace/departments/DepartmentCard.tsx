"use client";
import { Card, ProgressBar } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
import type { Department } from "../types/institution.types";
export function DepartmentCard({ department }: { department: Department }) {
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <Card className="!p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">{department.code}</p>
      <h3 className="mt-1 font-display font-bold text-ink">{department.name}</h3>
      <p className="mt-1 text-sm text-muted">Head: {department.head}</p>
      <div className="mt-3 flex justify-between text-sm text-muted"><span>{department.students} students</span><span>{department.activeCohorts} cohorts</span></div>
      <div className="mt-2"><ProgressBar value={department.learningCompletion} /></div>
      <button onClick={() => openDrawer("department-detail", department.id)} className="mt-3 text-sm font-medium text-primary hover:underline">View details</button>
    </Card>
  );
}
