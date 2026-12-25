"use client";
import {useState} from "react";
import {ArrowLeft} from "lucide-react";
import {noteSchema} from "../validation/notebook.schema";
import {useNotebookStore} from "../store/notebook-ui.store";
import {useResearchNotes} from "../hooks/useResearchNotes";
import {btn,btnPrimary,input} from "../components/notebook-ui";
import {NoteTypeSelector} from "./NoteTypeSelector";
import {NoteSourceReference} from "./NoteSourceReference";
import {NoteVersionHistory} from "./NoteVersionHistory";
import type {NoteType} from "../types/notebook.types";
export function ResearchNoteEditor(){
 const nb=useNotebookStore();const{save}=useResearchNotes();
 const note=nb.notes.find(n=>n.id===nb.activeNoteId)??nb.notes[0];
 const[title,setTitle]=useState(note?.title??"");const[body,setBody]=useState(note?.body??"");
 const[type,setType]=useState<NoteType>(note?.type??"Technical Explanation");const[err,setErr]=useState("");
 if(!note)return <p className="p-6 text-muted">No note selected.</p>;
 const submit=()=>{const r=noteSchema.safeParse({title,body});if(!r.success){setErr(r.error.issues[0].message);return}
  save({...note,title,body,type,edited:"Now",versions:[{at:"Now",body},...note.versions]});
  nb.set({view:"reader"});nb.notify("Note saved with new version")};
 return <section className="min-w-0 flex-1 overflow-y-auto bg-canvas p-5" aria-label="Expanded note editor">
  <button className={btn} onClick={()=>nb.set({view:"reader"})}><ArrowLeft size={15}/>Back to document</button>
  <div className="mx-auto mt-4 max-w-3xl space-y-4">
   <div className="flex flex-wrap items-center gap-3"><NoteTypeSelector value={type} onChange={setType}/>
    <NoteSourceReference section={note.section} page={note.page}/></div>
   <input className={`${input} font-display text-xl font-bold`} value={title} onChange={e=>setTitle(e.target.value)} aria-label="Note title"/>
   <textarea className={input} rows={12} value={body} onChange={e=>setBody(e.target.value)} aria-label="Note body"/>
   <p className="text-xs text-muted">Supports structured notes, equations (Σ), code and implementation ideas. Autosave indicator in header.</p>
   {err&&<p className="text-sm text-error">{err}</p>}
   <button className={btnPrimary} onClick={submit}>Save note</button>
   <NoteVersionHistory note={note}/></div></section>}
