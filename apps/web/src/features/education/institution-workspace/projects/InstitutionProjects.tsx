"use client";
import { Plus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
import { ProjectAssignmentTable } from "./ProjectAssignmentTable";
import { ProjectSubmissionSummary } from "./ProjectSubmissionSummary";
import { LiveGatedNotice } from "../../shared/components/education-states";
export function InstitutionProjects() {
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const mode = useInstitutionStore((s) => s.mode);
  if (mode === "live") return (<div className="space-y-5"><InstitutionPageHeader title="Engineering Projects" subtitle="Project assignment and evidence reviews arrive in a later phase; cohort assignments and grading are live under Cohorts." /><LiveGatedNotice title="Engineering Projects is not live yet" detail="Project assignment and evidence reviews arrive in a later phase; cohort assignments and grading are live under Cohorts. No sample data is shown for signed-in users." /></div>);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Engineering Projects" subtitle="Practical projects, submissions, reviews and engineering evidence.">
        <Btn variant="primary" onClick={() => openDrawer("assign-project")}><Plus className="h-4 w-4" />Assign Project</Btn>
      </InstitutionPageHeader>
      <Card><ProjectAssignmentTable /></Card>
      <ProjectSubmissionSummary />
    </div>
  );
}
