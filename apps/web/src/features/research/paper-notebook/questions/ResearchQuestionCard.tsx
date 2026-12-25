"use client";
import {useState} from "react";
import type {ResearchQuestion} from "../types/notebook.types";
import {btnPrimary,input} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
export function ResearchQuestionCard({q}:{q:ResearchQuestion}){
 const nb=useNotebookStore();const[ans,setAns]=useState("");
 return <article className="rounded-xl border border-border bg-surface p-4">
  <div className="flex items-start justify-between gap-2"><h4 className="font-semibold text-ink">{q.text}</h4>
  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${q.status==="answered"?"bg-success-soft text-success-strong":"bg-warning-soft text-warning-strong"}`}>{q.status}</span></div>
  {q.answer?<p className="mt-2 text-sm text-muted">{q.answer}</p>
  :<div className="mt-3 flex gap-2"><input className={input} placeholder="Write your answer…" value={ans} onChange={e=>setAns(e.target.value)} aria-label="Answer"/>
   <button className={btnPrimary} onClick={()=>{if(ans.trim().length<3)return;
    nb.set({questions:nb.questions.map(v=>v.id===q.id?{...v,answer:ans,status:"answered"}:v)});nb.notify("Question answered")}}>Answer</button></div>}
 </article>}
