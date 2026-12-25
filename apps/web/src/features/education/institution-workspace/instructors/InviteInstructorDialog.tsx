"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, inputCls } from "../../shared/components/education-ui";
import { emailSchema } from "../../shared/validation/education.schema";
import { useDepartments } from "../hooks/useDepartments";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
export function InviteInstructorDialog() {
  const closeDialog = useInstitutionStore((s) => s.closeDialog);
  const addInstructor = useInstitutionStore((s) => s.addInstructor);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { departments } = useDepartments();
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? "");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    if (name.trim().length < 2) { setError("Add the instructor name."); return; }
    if (!emailSchema.safeParse(email).success) { setError("Enter a valid email address."); return; }
    addInstructor({ id: nextId("ins"), name: name.trim(), email: email.trim(), departmentId, title: "Assistant Professor", cohorts: 0, students: 0, reviewsPending: 0, reviewsDone: 0 });
    showToast(`Instructor invitation created for ${email}.`);
    closeDialog();
  };
  return (
    <DialogShell title="Invite Instructor" onClose={closeDialog}>
      <div className="space-y-4">
        <Field label="Full name"><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Prof. …" /></Field>
        <Field label="Email" error={error}><input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="instructor@college.edu" /></Field>
        <Field label="Department"><select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={inputCls}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDialog}>Cancel</Btn><Btn variant="primary" onClick={submit}>Send invitation</Btn></div>
      </div>
    </DialogShell>
  );
}
