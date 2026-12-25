"use client";
import {useState} from "react";
import {DrawerShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssignResearchDrawer(){
  const open=useCohortStore(s=>s.assignResearchOpen);const set=useCohortStore(s=>s.set);const assign=useCohortStore(s=>s.assignResearch);
  const [paper,setPaper]=useState("");const [venue,setVenue]=useState("");const [due,setDue]=useState("");
  if(!open)return null;
  return <DrawerShell title="Assign Research Reading" onClose={()=>set({assignResearchOpen:false})}>
    <div className="space-y-3"><Field label="Paper title"><input className={inputCls} value={paper} onChange={e=>setPaper(e.target.value)}/></Field>
    <Field label="Venue / year"><input className={inputCls} value={venue} onChange={e=>setVenue(e.target.value)} placeholder="SOSP 2007"/></Field>
    <Field label="Reflection due"><input className={inputCls} value={due} onChange={e=>setDue(e.target.value)} placeholder="Jan 20, 2027"/></Field>
    <p className="text-xs text-muted">Students read via their Research Collection; only metadata + source link are shared unless licensing permits the PDF.</p></div>
    <div className="mt-6 flex justify-end gap-2"><Btn onClick={()=>set({assignResearchOpen:false})}>Cancel</Btn>
    <Btn variant="primary" disabled={!paper||!due} onClick={()=>{assign(paper,venue||"—",due);set({assignResearchOpen:false});}}>Assign to cohort</Btn></div>
  </DrawerShell>;
}
