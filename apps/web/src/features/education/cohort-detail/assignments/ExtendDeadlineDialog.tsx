"use client";
import {useState} from "react";
import {DialogShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function ExtendDeadlineDialog({assignmentId,onClose}:{assignmentId:string;onClose:()=>void}){
  const extend=useCohortStore(s=>s.extendDeadline);const [due,setDue]=useState("");
  return <DialogShell title="Extend Deadline" onClose={onClose}>
    <Field label="New due date"><input className={inputCls} value={due} onChange={e=>setDue(e.target.value)} placeholder="Jan 2, 2027"/></Field>
    <p className="mt-3 text-xs text-muted">The change is recorded in deadline revision history and students are notified.</p>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!due} onClick={()=>{extend(assignmentId,due);onClose();}}>Extend</Btn></div></DialogShell>;
}
