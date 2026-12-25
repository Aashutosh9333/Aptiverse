"use client";
import {useState} from "react";
import {Field,inputCls,Btn} from "../components/cohort-ui";
import {announcementSchema} from "../validation/cohort.schema";
import {useCohortStore} from "../store/cohort-ui.store";
export function AnnouncementEditor(){
  const add=useCohortStore(s=>s.addAnnouncement);
  const [form,setForm]=useState({title:"",body:"",audience:"All cohort students",status:"Published" as "Published"|"Scheduled"});const [error,setError]=useState("");
  return <div className="space-y-3"><p className="font-display font-bold text-ink">New announcement</p>
  <Field label="Title"><input className={inputCls} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></Field>
  <Field label="Message"><textarea className={inputCls} rows={3} value={form.body} onChange={e=>setForm({...form,body:e.target.value})}/></Field>
  <div className="grid grid-cols-2 gap-3"><Field label="Audience"><select className={inputCls} value={form.audience} onChange={e=>setForm({...form,audience:e.target.value})}><option>All cohort students</option><option>Teaching team</option><option>Team mentors</option></select></Field>
  <Field label="Status" error={error}><select className={inputCls} value={form.status} onChange={e=>setForm({...form,status:e.target.value as "Published"|"Scheduled"})}><option>Published</option><option>Scheduled</option></select></Field></div>
  <Btn variant="primary" onClick={()=>{const r=announcementSchema.safeParse(form);if(!r.success){setError(r.error.issues[0].message);return;}add({...form,date:"Today"});setForm({title:"",body:"",audience:"All cohort students",status:"Published"});}}>Save announcement</Btn></div>;
}
