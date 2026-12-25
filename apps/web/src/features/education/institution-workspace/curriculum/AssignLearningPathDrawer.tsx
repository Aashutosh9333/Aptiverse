"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { LEARNING_PATHS } from "../../shared/data/demo-seed";
import { useCohorts } from "../hooks/useCohorts";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { assignSchema } from "../validation/institution.schema";
import { CurriculumVersionSelector } from "./CurriculumVersionSelector";
import { institutionsApi } from "../../shared/services/institutions.api";
import { useEducationMutation } from "../../shared/hooks/useInstitutions";
export function AssignLearningPathDrawer() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const addCurriculum = useInstitutionStore((s) => s.addCurriculum);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts();
  const [item, setItem] = useState(LEARNING_PATHS[0]); const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [version, setVersion] = useState("v3.0 (latest)"); const [dueDate, setDueDate] = useState("Mar 31, 2027");
  const [error, setError] = useState<string | undefined>();
  const mode = useInstitutionStore((s) => s.mode);
  const orgId = useInstitutionStore((s) => s.orgId);
  const [kind, setKind] = useState("LEARNING_PATH");
  const [refId, setRefId] = useState("");
  const addLive = useEducationMutation(
    () => institutionsApi.addCurriculum(cohortId, { kind, refId: refId.trim() }),
    { orgId, cohortId },
  );
  const submit = () => {
    if (mode === "live") {
      if (!cohortId || !refId.trim()) { setError("Choose a cohort and enter the catalogue reference ID."); return; }
      addLive.mutate(undefined, {
        onSuccess: () => { showToast("Curriculum assigned to cohort."); closeDrawer(); },
        onError: (e) => setError(e instanceof Error ? e.message : "Could not assign curriculum."),
      });
      return;
    }
    const parsed = assignSchema.safeParse({ item, cohortId, dueDate });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    addCurriculum({ id: nextId("cur"), path: item, cohortId, version: version.replace(" (latest)", ""), assignedBy: "Dr. Ananya Deshmukh", dueDate, completion: 0, status: "Awaiting publication" });
    showToast(`${item} assigned — awaiting publication.`);
    closeDrawer();
  };
  return (
    <DrawerShell title="Assign Learning Path" onClose={closeDrawer}>
      <div className="space-y-4">
        {mode === "live" ? (<>
          <Field label="Catalogue kind" error={error}><select value={kind} onChange={(e) => setKind(e.target.value)} className={inputCls}>
            <option value="LEARNING_PATH">Learning path</option><option value="COURSE">Course</option>
            <option value="TOPIC">Topic</option><option value="PROJECT">Project</option>
            <option value="RESOURCE">Resource</option><option value="QUIZ">Quiz</option></select></Field>
          <Field label="Catalogue reference ID"><input value={refId} onChange={(e) => setRefId(e.target.value)} placeholder="ID from the learning catalogue" className={inputCls} /></Field>
        </>) : (<>
          <Field label="Learning path" error={error}><select value={item} onChange={(e) => setItem(e.target.value)} className={inputCls}>{LEARNING_PATHS.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Version"><CurriculumVersionSelector value={version} setValue={setVersion} /></Field>
        </>)}
        <Field label="Cohort"><select value={cohortId} onChange={(e) => setCohortId(e.target.value)} className={inputCls}>{cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Due date"><input value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} /></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDrawer}>Cancel</Btn><Btn variant="primary" onClick={submit}>Assign path</Btn></div>
      </div>
    </DrawerShell>
  );
}
