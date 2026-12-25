"use client";import {btnPrimary,input,Modal,Field} from "../components/career-ui";
import {useState} from "react";import {taskSchema} from "../validation/career.schema";import {usePrep} from "../store/preparation-ui.store";import {usePreparationTasks} from "../hooks/usePreparationTasks";import {todayAbbrev} from "../services/career.adapters";
export function PreparationTaskEditor(){const set=usePrep(s=>s.set);const mode=usePrep(s=>s.mode);const{addTask}=usePreparationTasks();const [form,setForm]=useState({title:"",minutes:30,area:"DSA Practice"});const [err,setErr]=useState("");
 return <Modal title="Add Preparation Task" onClose={()=>set({overlay:null})}>
 <form className="space-y-3" onSubmit={e=>{e.preventDefault();const r=taskSchema.safeParse(form);if(!r.success){setErr(r.error.issues[0].message);return}
  addTask({id:"t"+Date.now(),...form,done:false,day:mode==="live"?todayAbbrev():"Thu"});set({overlay:null});}}>
  <Field label="Task"><input className={input} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Solve 2 graph problems"/></Field>
  <Field label="Minutes"><input type="number" className={input} value={form.minutes} onChange={e=>setForm({...form,minutes:Number(e.target.value)})}/></Field>
  <Field label="Area"><select className={input} value={form.area} onChange={e=>setForm({...form,area:e.target.value})}>{["DSA Practice","Frontend","Backend","Resume Builder","Interview Prep","System Design","Portfolio"].map(a=><option key={a}>{a}</option>)}</select></Field>
  {err&&<p className="text-sm text-error">{err}</p>}<button className={btnPrimary}>Add Task</button></form></Modal>}
