"use client";
import {useState} from "react";
import {Modal,btn,btnPrimary,input} from "../components/notebook-ui";
import {shareSchema} from "../validation/notebook.schema";
import {useNotebookStore} from "../store/notebook-ui.store";
export function ShareNotebookDialog(){
 const nb=useNotebookStore();const[email,setEmail]=useState("");const[err,setErr]=useState("");
 return <Modal title="Share research content" onClose={()=>nb.set({dialog:null})}>
  <p className="mb-3 text-sm text-muted">Share your notebook notes (not the paper itself) with a collaborator. Simulated — no email is sent.</p>
  <input className={input} placeholder="collaborator@example.com" value={email} onChange={e=>setEmail(e.target.value)} aria-label="Collaborator email"/>
  {err&&<p className="mt-1 text-sm text-error">{err}</p>}
  <div className="mt-4 flex gap-2">
   <button className={btnPrimary} onClick={()=>{const r=shareSchema.safeParse({email});
    if(!r.success){setErr(r.error.issues[0].message);return}
    nb.set({dialog:null});nb.notify("Share invite recorded (simulated)")}}>Share notebook</button>
   <button className={btn} onClick={()=>nb.set({dialog:null})}>Cancel</button></div></Modal>}
