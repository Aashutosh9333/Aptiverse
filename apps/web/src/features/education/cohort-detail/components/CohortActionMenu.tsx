"use client";
import {useState} from "react";
import {Btn} from "./cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortActionMenu(){
  const [open,setOpen]=useState(false);const set=useCohortStore(s=>s.set);const notify=useCohortStore(s=>s.notify);const mode=useCohortStore(s=>s.mode);
  const item=(label:string,fn:()=>void)=>(<button key={label} onClick={()=>{fn();setOpen(false);}} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle">{label}</button>);
  return <div className="relative"><Btn onClick={()=>setOpen(!open)} aria-haspopup="menu">More Actions ▾</Btn>
  {open?<div role="menu" className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-border bg-surface p-2 shadow-xl">
    {item("Teaching team",()=>set({teachingTeamOpen:true}))}
    {item("Announcements",()=>set({announcementsOpen:true}))}
    {item("Export report",()=>set({exportOpen:true}))}
    {item("Edit cohort details",()=>set({editCohortOpen:true}))}
    {mode==="demo"?<>{item("Student-facing view (demo)",()=>set({roleView:"student"}))}
    {item("Preview loading state",()=>set({viewState:"loading"}))}
    {item("Preview empty state",()=>set({viewState:"empty"}))}
    {item("Preview error state",()=>set({viewState:"error"}))}
    {item("Duplicate cohort (demo)",()=>notify("Cohort duplicated as draft (demo preview)."))}</>:null}
  </div>:null}</div>;
}
