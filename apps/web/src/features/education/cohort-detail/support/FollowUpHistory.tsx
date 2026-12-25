"use client";
import {useState} from "react";
import {Btn,inputCls} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
import type {SupportPlan} from "../types/cohort.types";
export function FollowUpHistory({plan}:{plan:SupportPlan}){
  const addFollowUp=useCohortStore(s=>s.addFollowUp);const [note,setNote]=useState("");
  return <div className="mt-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Follow-ups</p>
  <ul className="mt-2 space-y-1.5 text-sm text-ink">{plan.followUps.map((f,i)=>(<li key={i}><span className="text-muted">{f.date}:</span> {f.note}</li>))}</ul>
  <div className="mt-3 flex gap-2"><input aria-label="Follow-up note" className={inputCls} value={note} onChange={e=>setNote(e.target.value)} placeholder="Add follow-up note…"/>
  <Btn disabled={!note} onClick={()=>{addFollowUp(plan.id,note);setNote("");}}>Add</Btn></div></div>;
}
