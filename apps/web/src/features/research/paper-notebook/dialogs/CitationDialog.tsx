"use client";
import {useState} from "react";
import {Copy} from "lucide-react";
import {Modal,btn,btnPrimary} from "../components/notebook-ui";
import {formatCitation} from "../utils/notebook.utils";
import {useNotebookStore} from "../store/notebook-ui.store";
export function CitationDialog(){
 const nb=useNotebookStore();const[style,setStyle]=useState("APA");
 const text=formatCitation(style);
 return <Modal title="Citation generator" onClose={()=>nb.set({dialog:null})}>
  <div className="mb-3 flex flex-wrap gap-1.5">{["APA","MLA","IEEE","BibTeX"].map(s=>
   <button key={s} onClick={()=>setStyle(s)} className={`rounded-full px-3 py-1 text-sm font-medium ${style===s?"bg-primary-filled text-white":"bg-surface-subtle text-muted"}`}>{s}</button>)}</div>
  <pre className="whitespace-pre-wrap rounded-xl bg-surface-subtle p-4 text-sm text-ink">{text}</pre>
  <p className="mt-2 text-xs text-muted">Passage reference: Section 3.2.1, page 4 (sample).</p>
  <div className="mt-4 flex gap-2">
   <button className={btnPrimary} onClick={()=>{navigator.clipboard?.writeText(text);nb.notify("Citation copied")}}><Copy size={15}/>Copy citation</button>
   <button className={btn} onClick={()=>nb.set({dialog:null})}>Close</button></div></Modal>}
