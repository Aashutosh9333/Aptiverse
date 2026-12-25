"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { PROJECT_TEMPLATES } from "../../shared/data/demo-seed";
import { useCohorts } from "../hooks/useCohorts";
import { useInstructors } from "../hooks/useInstructors";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { assignSchema } from "../validation/institution.schema";
export function AssignProjectDrawer() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const addProject = useInstitutionStore((s) => s.addProject);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts(); const { instructors } = useInstructors();
  const [item, setItem] = useState(PROJECT_TEMPLATES[0]); const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [instructor, setInstructor] = useState(instructors[0]?.name ?? ""); const [dueDate, setDueDate] = useState("Jan 31, 2027");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = assignSchema.safeParse({ item, cohortId, dueDate });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    addProject({ id: nextId("prj"), title: item, cohortId, instructor, submissions: 0, reviewed: 0, deadline: dueDate, status: "Open" });
    showToast(`${item} assigned to cohort.`);
    closeDrawer();
  };
  return (
    <DrawerShell title="Assign Engineering Project" onClose={closeDrawer}>
      <div className="space-y-4">
        <Field label="Project" error={error}><select value={item} onChange={(e) => setItem(e.target.value)} className={inputCls}>{PROJECT_TEMPLATES.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Cohort"><select value={cohortId} onChange={(e) => setCohortId(e.target.value)} className={inputCls}>{cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Reviewing instructor"><select value={instructor} onChange={(e) => setInstructor(e.target.value)} className={inputCls}>{instructors.map((i) => <option key={i.id}>{i.name}</option>)}</select></Field>
        <Field label="Deadline"><input value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} /></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDrawer}>Cancel</Btn><Btn variant="primary" onClick={submit}>Assign project</Btn></div>
      </div>
    </DrawerShell>
  );
}
