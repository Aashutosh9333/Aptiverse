"use client";
import {useState} from "react";
import {Drawer,btnPrimary,input} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
export function LinkProjectDrawer(){
 const nb=useNotebookStore();const[name,setName]=useState("");const[idea,setIdea]=useState("");
 return <Drawer title="Link engineering project" onClose={()=>nb.set({dialog:null})}>
  <p className="mb-3 text-sm text-muted">Connect this research to a practical Aptiverse project (simulated link).</p>
  <div className="space-y-3">
   <input className={input} placeholder="Project name" value={name} onChange={e=>setName(e.target.value)} aria-label="Project name"/>
   <textarea className={input} rows={3} placeholder="Implementation idea…" value={idea} onChange={e=>setIdea(e.target.value)} aria-label="Implementation idea"/>
   <button className={btnPrimary} onClick={()=>{if(name.trim().length<2)return;
    nb.set({projects:[...nb.projects,{id:`p${Date.now()}`,name,idea:idea||"Research application"}],dialog:null});nb.notify("Project linked")}}>Link project</button>
  </div></Drawer>}
