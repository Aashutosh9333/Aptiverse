"use client";
import { Plus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
import { AssessmentResults } from "./AssessmentResults";
import { AssessmentTable } from "./AssessmentTable";
import { LiveGatedNotice } from "../../shared/components/education-states";
export function AssessmentManagement() {
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const mode = useInstitutionStore((s) => s.mode);
  if (mode === "live") return (<div className="space-y-5"><InstitutionPageHeader title="Assessments" subtitle="Quiz-style assessments are not part of the live workspace yet; cohort assignments, submissions and the gradebook are live under Cohorts." /><LiveGatedNotice title="Assessments is not live yet" detail="Quiz-style assessments are not part of the live workspace yet; cohort assignments, submissions and the gradebook are live under Cohorts. No sample data is shown for signed-in users." /></div>);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Assessments" subtitle="Assigned assessments, attempts and academic evaluation results.">
        <Btn onClick={() => openDrawer("assessment-assign")}>Assign Assessment</Btn>
        <Btn variant="primary" onClick={() => openDrawer("assessment-editor")}><Plus className="h-4 w-4" />Create Assessment</Btn>
      </InstitutionPageHeader>
      <Card><AssessmentTable /></Card>
      <AssessmentResults />
    </div>
  );
}
