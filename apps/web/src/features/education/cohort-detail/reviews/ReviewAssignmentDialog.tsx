"use client";
import {useState} from "react";
import {DialogShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function ReviewAssignmentDialog(){
  const id=useCohortStore(s=>s.reviewAssignId);const set=useCohortStore(s=>s.set);const assign=useCohortStore(s=>s.assignReview);
  const [reviewer,setReviewer]=useState("Prof. Rahul Mehta");
  if(!id)return null;
  return <DialogShell title="Assign Reviewer" onClose={()=>set({reviewAssignId:null})}>
    <Field label="Reviewer"><select className={inputCls} value={reviewer} onChange={e=>setReviewer(e.target.value)}><option>Prof. Rahul Mehta</option><option>Dr. Priya Sharma</option><option>Prof. Neha Kulkarni</option></select></Field>
    <p className="mt-3 text-xs text-muted">Reviewers cannot review their own mentees' evidence in production policy.</p>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({reviewAssignId:null})}>Cancel</Btn><Btn variant="primary" onClick={()=>{assign(id,reviewer);set({reviewAssignId:null});}}>Assign</Btn></div></DialogShell>;
}
