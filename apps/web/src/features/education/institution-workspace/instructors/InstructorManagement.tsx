"use client";
import { UserPlus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
import { InstructorTable } from "./InstructorTable";
import { InstructorWorkload } from "./InstructorWorkload";
export function InstructorManagement() {
  const openDialog = useInstitutionStore((s) => s.openDialog);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Instructors" subtitle="Teaching assignments, department roles and reviewer workload.">
        <Btn variant="primary" onClick={() => openDialog("invite-instructor")}><UserPlus className="h-4 w-4" />Invite Instructor</Btn>
      </InstitutionPageHeader>
      <Card><InstructorTable /></Card>
      <InstructorWorkload />
    </div>
  );
}
