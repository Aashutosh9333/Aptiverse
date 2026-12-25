"use client";
import {useState} from "react";
import {Btn,DialogShell} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
import type {Student} from "../types/cohort.types";
export function StudentMembershipActions({student}:{student:Student}){
  const notify=useCohortStore(s=>s.notify);const set=useCohortStore(s=>s.set);
  const removeStudent=useCohortStore(s=>s.removeStudent);const mode=useCohortStore(s=>s.mode);
  const [confirm,setConfirm]=useState(false);
  return <div className="flex flex-wrap gap-2">
    {mode==="demo"?<Btn onClick={()=>set({supportStudentId:student.id})}>Academic support plan</Btn>:null}
    <Btn onClick={()=>notify(`Use the cohort conversation or Inbox to message ${student.name}.`)}>Message</Btn>
    <Btn variant="danger" onClick={()=>setConfirm(true)}>Remove from cohort</Btn>
    {confirm?<DialogShell title="Remove Student" onClose={()=>setConfirm(false)}>
      <p className="text-sm text-muted">Remove {student.name} from this cohort? Their submissions and grades stay on record, and the removal is audited.</p>
      <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>setConfirm(false)}>Cancel</Btn>
      <Btn variant="danger" onClick={()=>{removeStudent(student.id);setConfirm(false);}}>Confirm removal</Btn></div>
    </DialogShell>:null}
  </div>;
}
