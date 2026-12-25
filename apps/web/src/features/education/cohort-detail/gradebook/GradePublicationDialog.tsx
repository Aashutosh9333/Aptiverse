"use client";
import {DialogShell,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function GradePublicationDialog({open,onClose}:{open:boolean;onClose:()=>void}){
  const publishGrades=useCohortStore(s=>s.publishGrades);
  const mode=useCohortStore(s=>s.mode);
  if(!open)return null;
  return <DialogShell title="Release Grades" onClose={onClose}>
    <p className="text-sm text-muted">Release all draft grades to students? Each student sees only their own released grades — no cohort ranking.{mode==="demo"?" (Demo preview — nothing is saved.)":""}</p>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={()=>{publishGrades();onClose();}}>Release grades</Btn></div></DialogShell>;
}
