"use client";
import {useState} from "react";
import {Btn,Field,inputCls} from "../components/cohort-ui";
import {PublishResultsDialog} from "./PublishResultsDialog";
import {useCohortStore} from "../store/cohort-ui.store";
import type {Assessment} from "../types/cohort.types";
export function AssessmentEvaluation({assessment}:{assessment:Assessment}){
  const notify=useCohortStore(s=>s.notify);const [publish,setPublish]=useState(false);const [note,setNote]=useState("");
  return <div className="mt-6 space-y-4">
    <div className="rounded-2xl bg-surface-subtle p-4 text-sm text-ink">Evaluation queue: {assessment.status==="Closed"?"all attempts evaluated":"attempts arrive as students submit"}.</div>
    <Field label="Moderation note"><input className={inputCls} value={note} onChange={e=>setNote(e.target.value)} placeholder="e.g. Q7 accepted two valid approaches"/></Field>
    <div className="flex gap-2"><Btn onClick={()=>notify("Moderation note saved.")}>Save note</Btn><Btn variant="primary" onClick={()=>setPublish(true)}>Publish results</Btn></div>
    <PublishResultsDialog open={publish} onClose={()=>setPublish(false)} title={assessment.title}/>
  </div>;
}
