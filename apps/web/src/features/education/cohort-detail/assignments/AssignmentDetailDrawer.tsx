"use client";
import {DrawerShell,StatusBadge,ProgressBar,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssignmentDetailDrawer(){
  const id=useCohortStore(s=>s.assignmentId);const assignments=useCohortStore(s=>s.assignments);const set=useCohortStore(s=>s.set);const notify=useCohortStore(s=>s.notify);
  const a=assignments.find(x=>x.id===id);if(!a)return null;
  return <DrawerShell title="Assignment Detail" onClose={()=>set({assignmentId:null})}>
    <div className="flex items-start justify-between gap-3"><h3 className="font-display text-xl font-bold text-ink">{a.title}</h3><StatusBadge status={a.status}/></div>
    <p className="mt-2 text-sm text-muted">{a.type} · {a.phase} · Due {a.due} · {a.points} points</p>
    <p className="mt-4 text-sm leading-6 text-ink">{a.instructions}</p>
    <div className="mt-5"><ProgressBar value={Math.round((a.submitted/a.total)*100)}/><p className="mt-1 text-xs text-muted">{a.submitted} of {a.total} students submitted</p></div>
    <div className="mt-6 flex gap-2"><Btn variant="primary" onClick={()=>set({assignmentId:null,submissionsFor:a.id})}>Manage submissions</Btn>
    <Btn onClick={()=>notify("Assignment duplicated as draft.")}>Duplicate</Btn></div>
  </DrawerShell>;
}
