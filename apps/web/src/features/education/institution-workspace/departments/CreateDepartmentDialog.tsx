"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, inputCls } from "../../shared/components/education-ui";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { departmentSchema } from "../validation/institution.schema";
export function CreateDepartmentDialog() {
  const closeDialog = useInstitutionStore((s) => s.closeDialog);
  const addDepartment = useInstitutionStore((s) => s.addDepartment);
  const showToast = useInstitutionStore((s) => s.showToast);
  const [name, setName] = useState(""); const [code, setCode] = useState(""); const [head, setHead] = useState("");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = departmentSchema.safeParse({ name, code, head });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    addDepartment({ id: nextId("dept"), name: parsed.data.name, code: parsed.data.code.toUpperCase(), head: parsed.data.head, students: 0, activeCohorts: 0, learningCompletion: 0, projectsCompleted: 0, validEvidence: 0 });
    showToast(`Department ${parsed.data.name} created.`);
    closeDialog();
  };
  return (
    <DialogShell title="Create Department" onClose={closeDialog}>
      <div className="space-y-4">
        <Field label="Department name" error={error}><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
        <Field label="Code"><input value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} placeholder="e.g. CSE" /></Field>
        <Field label="Department head"><input value={head} onChange={(e) => setHead(e.target.value)} className={inputCls} /></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDialog}>Cancel</Btn><Btn variant="primary" onClick={submit}>Create department</Btn></div>
      </div>
    </DialogShell>
  );
}
