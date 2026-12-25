"use client";
import {DialogShell,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function PublishResultsDialog({open,onClose,title}:{open:boolean;onClose:()=>void;title:string}){
  const notify=useCohortStore(s=>s.notify);
  if(!open)return null;
  return <DialogShell title="Publish Results" onClose={onClose}>
    <p className="text-sm text-muted">Publish evaluated results for “{title}”? Each student sees only their own result and feedback.</p>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={()=>{notify("Results published to students.");onClose();}}>Publish</Btn></div></DialogShell>;
}
