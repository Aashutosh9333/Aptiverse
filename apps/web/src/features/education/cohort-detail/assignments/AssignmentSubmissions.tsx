"use client";
import {useState} from "react";
import {DrawerShell,StatusBadge,Btn,EmptyState} from "../components/cohort-ui";
import {AssignmentFeedback} from "./AssignmentFeedback";
import {ExtendDeadlineDialog} from "./ExtendDeadlineDialog";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssignmentSubmissions(){
  const id=useCohortStore(s=>s.submissionsFor);const assignments=useCohortStore(s=>s.assignments);const submissions=useCohortStore(s=>s.submissions);const set=useCohortStore(s=>s.set);
  const [extend,setExtend]=useState(false);
  const a=assignments.find(x=>x.id===id);if(!a)return null;
  const list=submissions.filter(s=>s.assignmentId===a.id);
  return <DrawerShell title={`Submissions — ${a.title}`} onClose={()=>set({submissionsFor:null})}>
    <div className="mb-4 flex items-center justify-between"><p className="text-sm text-muted">{a.submitted}/{a.total} submitted · Due {a.due}</p><Btn onClick={()=>setExtend(true)}>Extend deadline</Btn></div>
    {list.length===0?<EmptyState title="No submissions yet" detail="Submissions appear here as students submit."/>:
    <ul className="space-y-4">{list.map(s=>(<li key={s.id} className="rounded-2xl border border-border p-4">
      <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-ink">{s.student}</p><StatusBadge status={s.status}/><span className="text-xs text-muted">{s.submittedAt} · {s.repo}</span></div>
      <AssignmentFeedback submission={s}/></li>))}</ul>}
    {extend?<ExtendDeadlineDialog assignmentId={a.id} onClose={()=>setExtend(false)}/>:null}
  </DrawerShell>;
}
