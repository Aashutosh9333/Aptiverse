"use client";
import { Plus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
import { CurriculumAssignmentList } from "./CurriculumAssignmentList";
export function InstitutionCurriculum() {
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Curriculum" subtitle="Versioned learning programs and academic assignments for cohorts.">
        <Btn variant="primary" onClick={() => openDrawer("assign-path")}><Plus className="h-4 w-4" />Assign Learning Path</Btn>
      </InstitutionPageHeader>
      <Card><CurriculumAssignmentList /></Card>
    </div>
  );
}
