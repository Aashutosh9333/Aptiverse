"use client";
import { Btn } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
import type { Student } from "../types/institution.types";
export function StudentMembershipActions({ student }: { student: Student }) {
  const updateStudentStatus = useInstitutionStore((s) => s.updateStudentStatus);
  const showToast = useInstitutionStore((s) => s.showToast);
  const act = (status: Student["status"], msg: string) => { updateStudentStatus(student.id, status); showToast(msg); };
  return (
    <div className="flex flex-wrap gap-2">
      {student.status !== "Active" && <Btn variant="soft" onClick={() => act("Active", `${student.name} is now Active.`)}>Activate</Btn>}
      {student.status === "Active" && <Btn onClick={() => act("Paused", `${student.name} paused.`)}>Pause membership</Btn>}
      {student.status === "Invited" && <Btn onClick={() => showToast(`Invitation resent to ${student.email}.`)}>Resend invitation</Btn>}
    </div>
  );
}
