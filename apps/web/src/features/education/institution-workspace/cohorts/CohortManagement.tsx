"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
import { CohortCard } from "./CohortCard";
import { CohortFilters } from "./CohortFilters";
import { CohortTable } from "./CohortTable";
export function CohortManagement() {
  const { cohorts } = useCohorts();
  const { departmentId } = useAcademicFilters();
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const [status, setStatus] = useState("All");
  const rows = cohorts.filter((c) => (departmentId === "all" || c.departmentId === departmentId) && (status === "All" || c.status === status));
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Cohorts" subtitle="Academic groups with curriculum, projects and assessments.">
        <Btn variant="primary" onClick={() => openDrawer("create-cohort")}><Plus className="h-4 w-4" />Create Cohort</Btn>
      </InstitutionPageHeader>
      <CohortFilters status={status} setStatus={setStatus} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.slice(0, 3).map((c) => <CohortCard key={c.id} cohort={c} />)}</div>
      <Card><CohortTable cohorts={rows} /></Card>
    </div>
  );
}
