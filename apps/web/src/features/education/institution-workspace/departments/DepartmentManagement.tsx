"use client";
import { Plus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
import { DepartmentAnalytics } from "./DepartmentAnalytics";
import { DepartmentCard } from "./DepartmentCard";
import { DepartmentTable } from "./DepartmentTable";
import { ProgramsTermsPanel } from "../components/LiveInstitutionPanels";
export function DepartmentManagement() {
  const { departments } = useDepartments();
  const openDialog = useInstitutionStore((s) => s.openDialog);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Departments" subtitle="Academic departments, heads and department-scoped membership.">
        <Btn variant="primary" onClick={() => openDialog("create-department")}><Plus className="h-4 w-4" />Create Department</Btn>
      </InstitutionPageHeader>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{departments.map((d) => <DepartmentCard key={d.id} department={d} />)}</div>
      <Card><DepartmentTable /></Card>
      <DepartmentAnalytics />
      <ProgramsTermsPanel />
    </div>
  );
}
