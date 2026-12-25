"use client";
import {useState} from "react";
import {Card,SectionTitle,Btn,DialogShell} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortLifecycleActions(){
  const archived=useCohortStore(s=>s.archived);const archiveCohort=useCohortStore(s=>s.archiveCohort);
  const [confirm,setConfirm]=useState(false);
  return <Card><SectionTitle title="Cohort Lifecycle" detail={archived?"This cohort is archived.":"Archive when the program ends; records and evidence stay readable."}/>
  {archived?<Btn variant="primary" onClick={()=>archiveCohort(false)}>Restore cohort</Btn>:
  <Btn variant="danger" onClick={()=>setConfirm(true)}>Archive cohort</Btn>}
  {confirm?<DialogShell title="Archive Cohort" onClose={()=>setConfirm(false)}><p className="text-sm text-muted">Students lose write access; progress, grades and evidence remain available to authorized staff.</p>
  <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>setConfirm(false)}>Cancel</Btn><Btn variant="danger" onClick={()=>{archiveCohort(true);setConfirm(false);}}>Archive</Btn></div></DialogShell>:null}</Card>;
}
