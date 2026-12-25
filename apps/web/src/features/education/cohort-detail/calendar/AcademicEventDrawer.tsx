"use client";
import {useState} from "react";
import {DrawerShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {eventSchema} from "../validation/cohort.schema";
import {useCohortStore} from "../store/cohort-ui.store";
export function AcademicEventDrawer({open,onClose}:{open:boolean;onClose:()=>void}){
  const addEvent=useCohortStore(s=>s.addEvent);
  const [form,setForm]=useState({title:"",date:"",kind:"Session",detail:""});const [error,setError]=useState("");
  if(!open)return null;
  return <DrawerShell title="Add Academic Event" onClose={onClose}>
    <div className="space-y-3"><Field label="Title"><input className={inputCls} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></Field>
    <Field label="Date"><input className={inputCls} value={form.date} onChange={e=>setForm({...form,date:e.target.value})} placeholder="Jan 20, 2027"/></Field>
    <Field label="Kind"><select className={inputCls} value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}><option>Session</option><option>Assignment</option><option>Exam</option><option>Milestone</option></select></Field>
    <Field label="Detail" error={error}><input className={inputCls} value={form.detail} onChange={e=>setForm({...form,detail:e.target.value})}/></Field></div>
    <div className="mt-6 flex justify-end gap-2"><Btn onClick={onClose}>Cancel</Btn>
    <Btn variant="primary" onClick={()=>{const r=eventSchema.safeParse(form);if(!r.success){setError(r.error.issues[0].message);return;}addEvent(form);onClose();}}>Add event</Btn></div>
  </DrawerShell>;
}
