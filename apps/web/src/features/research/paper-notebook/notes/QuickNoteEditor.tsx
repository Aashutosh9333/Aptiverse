"use client";
import {useState} from "react";
import {noteSchema} from "../validation/notebook.schema";
import {useResearchNotes} from "../hooks/useResearchNotes";
import {useNotebookStore} from "../store/notebook-ui.store";
import {btn,btnPrimary,input} from "../components/notebook-ui";
export function QuickNoteEditor(){
 const[body,setBody]=useState("");const[err,setErr]=useState("");
 const{notes,save}=useResearchNotes();const notify=useNotebookStore(s=>s.notify);
 const submit=()=>{const title=body.split(/[.!?]/)[0].slice(0,48)||"Quick note";
  const r=noteSchema.safeParse({title,body});if(!r.success){setErr(r.error.issues[0].message);return}
  save({id:`n${Date.now()}`,code:`Note ${String(notes.length+1).padStart(2,"0")}`,title,type:"Technical Explanation",section:"Quick capture",page:4,body,tags:[],linkedHighlights:0,edited:"Now",versions:[{at:"Now",body}]});
  setBody("");setErr("");notify("Note saved")};
 return <div className="rounded-xl border border-border bg-surface p-3">
  <textarea className={input} rows={3} placeholder="Capture an insight, question or implementation idea…" value={body} onChange={e=>setBody(e.target.value)} aria-label="Quick note"/>
  <div className="mt-2 flex items-center gap-2 text-sm text-muted">
   <span className="font-bold">B</span><span className="italic">/</span><span>H</span><span>Σ</span>
   <span className="ml-auto flex gap-2"><button className={btn} onClick={()=>setBody("")}>Cancel</button>
   <button className={btnPrimary} onClick={submit}>Save Note</button></span></div>
  {err&&<p className="mt-1 text-sm text-error">{err}</p>}</div>}
