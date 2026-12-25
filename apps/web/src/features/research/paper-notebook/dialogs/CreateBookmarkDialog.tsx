"use client";
import {useState} from "react";
import {Modal,btn,btnPrimary,input} from "../components/notebook-ui";
import {bookmarkSchema} from "../validation/notebook.schema";
import {useBookmarks} from "../hooks/useBookmarks";
import {useNotebookStore} from "../store/notebook-ui.store";
import {usePdfStore} from "../store/pdf-viewer.store";
export function CreateBookmarkDialog(){
 const nb=useNotebookStore();const{add}=useBookmarks();const page=usePdfStore(s=>s.page);
 const[label,setLabel]=useState("");const[err,setErr]=useState("");
 return <Modal title="Add bookmark" onClose={()=>nb.set({dialog:null})}>
  <p className="mb-3 text-sm text-muted">Bookmark current page {page}.</p>
  <input className={input} placeholder="Bookmark label" value={label} onChange={e=>setLabel(e.target.value)} aria-label="Bookmark label"/>
  {err&&<p className="mt-1 text-sm text-error">{err}</p>}
  <div className="mt-4 flex gap-2">
   <button className={btnPrimary} onClick={()=>{const r=bookmarkSchema.safeParse({label});
    if(!r.success){setErr(r.error.issues[0].message);return}
    add({id:`b${Date.now()}`,label,page,section:`Page ${page}`});nb.set({dialog:null});nb.notify("Bookmark added")}}>Add bookmark</button>
   <button className={btn} onClick={()=>nb.set({dialog:null})}>Cancel</button></div></Modal>}
