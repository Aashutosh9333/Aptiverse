"use client";import {btn} from "../components/career-ui";
import {useState} from "react";import {usePrep} from "../store/preparation-ui.store";
export function PreparationActionMenu(){const set=usePrep(s=>s.set);const [open,setOpen]=useState(false);
 const items:[string,string][]=[["goal","Edit Career Goal"],["role","Change Target Role"],["plan","Create Preparation Plan"],["task","Add Preparation Task"],["reminders","Reminder Settings"],["coach","AI Career Coach"]];
 return <div className="relative"><button className={btn} onClick={()=>setOpen(!open)}>More Actions ▾</button>
 {open&&<div className="absolute right-0 z-40 mt-1 w-56 rounded-xl border border-border bg-surface p-1 shadow-xl">
 {items.map(([id,label])=><button key={id} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle"
  onClick={()=>{setOpen(false);set({overlay:id});}}>{label}</button>)}
 <div className="border-t border-border px-3 py-2 text-xs text-muted">Preview states:
  {(["loading","empty","error","ready"] as const).map(v=><button key={v} className="ml-2 font-medium text-primary" onClick={()=>{setOpen(false);set({viewState:v});}}>{v}</button>)}</div>
 </div>}</div>}
