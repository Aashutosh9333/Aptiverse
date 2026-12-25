"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { assessmentSchema } from "../validation/institution.schema";
export function AssessmentEditor() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const addAssessment = useInstitutionStore((s) => s.addAssessment);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts();
  const [title, setTitle] = useState(""); const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [questions, setQuestions] = useState(20); const [dueDate, setDueDate] = useState("Feb 10, 2027");
  const [error, setError] = useState<string | undefined>();
  const submit = (publish: boolean) => {
    const parsed = assessmentSchema.safeParse({ title, cohortId, questions, dueDate });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    addAssessment({ id: nextId("asm"), title: parsed.data.title, cohortId, questions: parsed.data.questions, attempts: 0, averageScore: 0, status: publish ? "Published" : "Draft", dueDate });
    showToast(`Assessment ${publish ? "published" : "saved as draft"}.`);
    closeDrawer();
  };
  return (
    <DrawerShell title="Create Assessment" onClose={closeDrawer}>
      <div className="space-y-4">
        <Field label="Title" error={error}><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="e.g. PostgreSQL Fundamentals Check" /></Field>
        <Field label="Cohort"><select value={cohortId} onChange={(e) => setCohortId(e.target.value)} className={inputCls}>{cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Questions"><input type="number" min={1} max={200} value={questions} onChange={(e) => setQuestions(Number(e.target.value))} className={inputCls} /></Field>
        <Field label="Due date"><input value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} /></Field>
        <div className="flex justify-end gap-2"><Btn onClick={() => submit(false)}>Save draft</Btn><Btn variant="primary" onClick={() => submit(true)}>Publish assessment</Btn></div>
      </div>
    </DrawerShell>
  );
}
