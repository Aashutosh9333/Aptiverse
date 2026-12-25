"use client";
import {DrawerShell,StatusBadge} from "../components/cohort-ui";
import {AssessmentAttempts} from "./AssessmentAttempts";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssessmentDetailDrawer(){
  const id=useCohortStore(s=>s.evaluationId);const assessments=useCohortStore(s=>s.assessments);const set=useCohortStore(s=>s.set);
  const a=assessments.find(x=>x.id===id);if(!a)return null;
  return <DrawerShell title="Assessment Evaluation" onClose={()=>set({evaluationId:null})}>
    <div className="flex items-start justify-between gap-3"><h3 className="font-display text-xl font-bold text-ink">{a.title}</h3><StatusBadge status={a.status}/></div>
    <p className="mt-2 text-sm text-muted">{a.kind} · {a.date}</p><div className="mt-4"><AssessmentAttempts assessment={a}/></div>
    <AssessmentEvaluation assessment={a}/>
  </DrawerShell>;
}
import {AssessmentEvaluation} from "./AssessmentEvaluation";
