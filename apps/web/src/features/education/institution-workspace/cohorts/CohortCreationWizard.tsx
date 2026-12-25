"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/education-ui";
import { LEARNING_PATHS } from "../../shared/data/demo-seed";
import { useDepartments } from "../hooks/useDepartments";
import { useInstructors } from "../hooks/useInstructors";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { cohortSchema } from "../validation/institution.schema";
export function CohortCreationWizard({ onDone }: { onDone: () => void }) {
  const addCohort = useInstitutionStore((s) => s.addCohort);
  const showToast = useInstitutionStore((s) => s.showToast);
  const cohorts = useInstitutionStore((s) => s.cohorts);
  const { departments } = useDepartments(); const { instructors } = useInstructors();
  const [step, setStep] = useState(1);
  const [name, setName] = useState(""); const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? "");
  const [instructor, setInstructor] = useState(instructors[0]?.name ?? ""); const [program, setProgram] = useState(LEARNING_PATHS[0]);
  const [capacity, setCapacity] = useState(60); const [error, setError] = useState<string | undefined>();
  const validate = () => {
    const parsed = cohortSchema.safeParse({ name, departmentId, instructor, program, capacity });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return false; }
    setError(undefined); return true;
  };
  const create = () => {
    if (!validate()) { setStep(1); return; }
    const code = `COH-2026-${String(cohorts.length + 1).padStart(3, "0")}`;
    addCohort({ id: nextId("coh"), code, name: name.trim(), departmentId, instructor, students: 0, completion: 0, program, activeProjects: 0, status: "Starting soon", capacity });
    showToast(`Cohort ${code} created. Add students from the Students tab.`);
    onDone();
  };
  return (
    <div className="space-y-4">
      <ol className="flex gap-2 text-xs font-semibold">{["1. Basics", "2. Program", "3. Review"].map((s, i) => <li key={s} className={`rounded-full px-3 py-1 ${step === i + 1 ? "bg-pill text-primary-strong" : "bg-surface-subtle text-muted"}`}>{s}</li>)}</ol>
      {step === 1 && (<>
        <Field label="Cohort name" error={error}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Full-Stack Engineering — CSE 2028" className={inputCls} /></Field>
        <Field label="Department"><select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={inputCls}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Lead instructor"><select value={instructor} onChange={(e) => setInstructor(e.target.value)} className={inputCls}>{instructors.map((i) => <option key={i.id}>{i.name}</option>)}</select></Field>
        <div className="flex justify-end"><Btn variant="primary" onClick={() => validate() && setStep(2)}>Continue</Btn></div>
      </>)}
      {step === 2 && (<>
        <Field label="Learning program"><select value={program} onChange={(e) => setProgram(e.target.value)} className={inputCls}>{LEARNING_PATHS.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Student capacity"><input type="number" min={1} max={500} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className={inputCls} /></Field>
        <div className="flex justify-between"><Btn onClick={() => setStep(1)}>Back</Btn><Btn variant="primary" onClick={() => validate() && setStep(3)}>Review</Btn></div>
      </>)}
      {step === 3 && (<>
        <dl className="space-y-2 rounded-xl bg-surface-subtle p-4 text-sm">
          {[["Name", name], ["Department", departments.find((d) => d.id === departmentId)?.name ?? ""], ["Instructor", instructor], ["Program", program], ["Capacity", String(capacity)]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium text-ink">{v}</dd></div>
          ))}
        </dl>
        <div className="flex justify-between"><Btn onClick={() => setStep(2)}>Back</Btn><Btn variant="primary" onClick={create}>Create cohort</Btn></div>
      </>)}
    </div>
  );
}
