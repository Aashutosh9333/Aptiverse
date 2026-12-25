"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, inputCls } from "../../shared/components/education-ui";
import { inviteSchema, parseEmailList } from "../../shared/validation/education.schema";
import { useDepartments } from "../hooks/useDepartments";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
export function InviteStudentDialog() {
  const closeDialog = useInstitutionStore((s) => s.closeDialog);
  const addStudents = useInstitutionStore((s) => s.addStudents);
  const showToast = useInstitutionStore((s) => s.showToast);
  const cohorts = useInstitutionStore((s) => s.cohorts);
  const { departments } = useDepartments();
  const [emails, setEmails] = useState(""); const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? "");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = inviteSchema.safeParse({ emails, role: "student", departmentId });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    const { valid, invalid } = parseEmailList(emails);
    if (valid.length === 0) { setError("No valid email addresses found."); return; }
    addStudents(valid.map((email) => ({ id: nextId("stu"), name: email.split("@")[0].replace(/[._]/g, " "), email, departmentId, cohortId: cohorts[0]?.id ?? "", year: "Third Year", status: "Invited" as const, completion: 0, projects: 0, evidence: 0, lastActive: "—" })));
    showToast(`${valid.length} student invitation(s) created${invalid.length ? `; ${invalid.length} invalid skipped` : ""}.`);
    closeDialog();
  };
  return (
    <DialogShell title="Invite Students" onClose={closeDialog}>
      <div className="space-y-4">
        <Field label="Email addresses" error={error}><textarea value={emails} onChange={(e) => setEmails(e.target.value)} rows={4} placeholder="student1@college.edu, student2@college.edu" className={inputCls} /></Field>
        <Field label="Department"><select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={inputCls}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <p className="text-xs text-muted">Invited students join after accepting their invitation.</p>
        <div className="flex justify-end gap-2"><Btn onClick={closeDialog}>Cancel</Btn><Btn variant="primary" onClick={submit}>Send invitations</Btn></div>
      </div>
    </DialogShell>
  );
}
