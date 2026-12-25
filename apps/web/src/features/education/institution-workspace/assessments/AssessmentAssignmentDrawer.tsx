"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AssessmentAssignmentDrawer() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const assessments = useInstitutionStore((s) => s.assessments);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts();
  const [assessmentId, setAssessmentId] = useState(assessments[0]?.id ?? ""); const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const submit = () => {
    const a = assessments.find((x) => x.id === assessmentId); const c = cohorts.find((x) => x.id === cohortId);
    showToast(`${a?.title ?? "Assessment"} assigned to ${c?.name ?? "cohort"}.`);
    closeDrawer();
  };
  return (
    <DrawerShell title="Assign Assessment" onClose={closeDrawer}>
      <div className="space-y-4">
        <Field label="Assessment"><select value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)} className={inputCls}>{assessments.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></Field>
        <Field label="Cohort"><select value={cohortId} onChange={(e) => setCohortId(e.target.value)} className={inputCls}>{cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDrawer}>Cancel</Btn><Btn variant="primary" onClick={submit}>Assign assessment</Btn></div>
      </div>
    </DrawerShell>
  );
}
