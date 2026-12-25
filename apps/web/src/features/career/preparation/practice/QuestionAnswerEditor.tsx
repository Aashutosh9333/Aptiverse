"use client";import {btnPrimary,input,Field} from "../components/career-ui";
import {useState} from "react";import {answerSchema} from "../validation/career.schema";import {usePrep} from "../store/preparation-ui.store";
export function QuestionAnswerEditor({questionId}:{questionId:string}){const{answers,set,markAttempted}=usePrep();
 const [text,setText]=useState(answers[questionId]||"");const [err,setErr]=useState("");
 return <div className="space-y-2"><Field label="Your answer"><textarea rows={6} className={input} value={text} onChange={e=>setText(e.target.value)} placeholder="Explain clearly, with a project example…"/></Field>
 {err&&<p className="text-sm text-error">{err}</p>}
 <button className={btnPrimary} onClick={()=>{const r=answerSchema.safeParse({answer:text});if(!r.success){setErr(r.error.issues[0].message);return}
  set({answers:{...answers,[questionId]:text},toast:"Answer saved (sample)."});markAttempted(questionId);}}>Save Answer</button></div>}
