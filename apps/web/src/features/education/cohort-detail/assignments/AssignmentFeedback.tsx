"use client";
import {useState} from "react";
import {Field,inputCls,Btn} from "../components/cohort-ui";
import {gradeSchema} from "../validation/cohort.schema";
import {useCohortStore} from "../store/cohort-ui.store";
import type {Submission} from "../types/cohort.types";
export function AssignmentFeedback({submission}:{submission:Submission}){
  const gradeSubmission=useCohortStore(s=>s.gradeSubmission);
  const [grade,setGrade]=useState(submission.grade??"");const [feedback,setFeedback]=useState(submission.feedback??"");const [error,setError]=useState("");
  return <div className="mt-3 grid gap-3 sm:grid-cols-[110px_1fr_auto] sm:items-end">
    <Field label="Grade /100"><input type="number" className={inputCls} value={grade} onChange={e=>setGrade(e.target.value)}/></Field>
    <Field label="Feedback" error={error}><input className={inputCls} value={feedback} onChange={e=>setFeedback(e.target.value)} placeholder="Specific, actionable feedback…"/></Field>
    <Btn variant="primary" onClick={()=>{const r=gradeSchema.safeParse({grade,feedback});if(!r.success){setError(r.error.issues[0].message);return;}gradeSubmission(submission.id,Number(grade),feedback);}}>Save grade</Btn>
  </div>;
}
