"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { RESEARCH_COLLECTIONS } from "../../shared/data/demo-seed";
import { useCohorts } from "../hooks/useCohorts";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { assignSchema } from "../validation/institution.schema";
export function AssignResearchDrawer() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const addResearch = useInstitutionStore((s) => s.addResearch);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts();
  const [item, setItem] = useState(RESEARCH_COLLECTIONS[0]); const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [dueDate, setDueDate] = useState("Feb 15, 2027"); const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = assignSchema.safeParse({ item, cohortId, dueDate });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    addResearch({ id: nextId("res"), collection: item, cohortId, papers: 5, assignedBy: "Dr. Ananya Deshmukh", completion: 0 });
    showToast(`${item} assigned for reading by ${dueDate}.`);
    closeDrawer();
  };
  return (
    <DrawerShell title="Assign Research Collection" onClose={closeDrawer}>
      <div className="space-y-4">
        <Field label="Collection" error={error}><select value={item} onChange={(e) => setItem(e.target.value)} className={inputCls}>{RESEARCH_COLLECTIONS.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Cohort"><select value={cohortId} onChange={(e) => setCohortId(e.target.value)} className={inputCls}>{cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Reading due date"><input value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} /></Field>
        <p className="text-xs text-muted">Papers open in the Research Collection (P35) and Paper Notebook (P36); private student annotations stay private.</p>
        <div className="flex justify-end gap-2"><Btn onClick={closeDrawer}>Cancel</Btn><Btn variant="primary" onClick={submit}>Assign research</Btn></div>
      </div>
    </DrawerShell>
  );
}
