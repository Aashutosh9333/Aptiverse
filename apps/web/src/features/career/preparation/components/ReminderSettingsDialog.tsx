"use client";import {btnPrimary,input,Modal,Field} from "../components/career-ui";
import {useState} from "react";import {usePrep} from "../store/preparation-ui.store";import {reminderSchema} from "../validation/career.schema";
export function ReminderSettingsDialog(){const{reminders,set}=usePrep();const [form,setForm]=useState(reminders);const [err,setErr]=useState("");
 return <Modal title="Reminder Settings" onClose={()=>set({overlay:null})}>
 <form className="space-y-3" onSubmit={e=>{e.preventDefault();const r=reminderSchema.safeParse(form);
  if(!r.success){setErr(r.error.issues[0].message);return} set({reminders:form,overlay:null,toast:"Reminders saved (demo, local only)."});}}>
  <Field label="Daily reminder time"><input type="time" className={input} value={form.time} onChange={e=>setForm({...form,time:e.target.value})}/></Field>
  <Field label="Days"><input className={input} value={form.days} onChange={e=>setForm({...form,days:e.target.value})}/></Field>
  {err&&<p className="text-sm text-error">{err}</p>}<button className={btnPrimary}>Save Reminders</button></form></Modal>}
