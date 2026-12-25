"use client";
import {useState} from "react";
import {questionSchema} from "../validation/notebook.schema";
import {btnPrimary,input} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
export function ResearchQuestionEditor(){
 const nb=useNotebookStore();const[text,setText]=useState("");const[err,setErr]=useState("");
 return <div className="rounded-xl border border-border bg-surface p-4">
  <label className="mb-2 block text-sm font-semibold text-ink">New research question</label>
  <div className="flex gap-2"><input className={input} value={text} onChange={e=>setText(e.target.value)}
   placeholder="What do you want to understand?" aria-label="New research question"/>
  <button className={btnPrimary} onClick={()=>{const r=questionSchema.safeParse({text});
   if(!r.success){setErr(r.error.issues[0].message);return}
   nb.set({questions:[{id:`q${Date.now()}`,text,answer:"",status:"open"},...nb.questions]});setText("");setErr("");nb.notify("Question added")}}>Add</button></div>
  {err&&<p className="mt-1 text-sm text-error">{err}</p>}</div>}
