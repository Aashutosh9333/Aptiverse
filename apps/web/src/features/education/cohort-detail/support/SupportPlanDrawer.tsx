"use client";
import {useEffect,useState} from "react";
import {DrawerShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {supportPlanSchema} from "../validation/cohort.schema";
import {useCohortStore} from "../store/cohort-ui.store";
export function SupportPlanDrawer(){
  const studentId=useCohortStore(s=>s.supportStudentId);const students=useCohortStore(s=>s.students);const plans=useCohortStore(s=>s.supportPlans);
  const set=useCohortStore(s=>s.set);const save=useCohortStore(s=>s.saveSupportPlan);
  const student=students.find(s=>s.id===studentId);const existing=plans.find(p=>p.studentId===studentId);
  const [form,setForm]=useState({goal:"",actions:"",mentor:"Prof. Rahul Mehta",reviewDate:""});const [error,setError]=useState("");
  useEffect(()=>{if(existing)setForm({goal:existing.goal,actions:existing.actions,mentor:existing.mentor,reviewDate:existing.reviewDate});},[studentId]);
  if(!student)return null;
  return <DrawerShell title={`Academic Support Plan — ${student.name}`} onClose={()=>set({supportStudentId:null})}>
    <p className="mb-4 rounded-2xl bg-warning-soft p-3 text-sm text-warning-strong">Private: visible only to the teaching team and the student. Never used for public ranking.</p>
    <div className="space-y-3"><Field label="Goal"><textarea className={inputCls} rows={2} value={form.goal} onChange={e=>setForm({...form,goal:e.target.value})}/></Field>
    <Field label="Support actions"><textarea className={inputCls} rows={3} value={form.actions} onChange={e=>setForm({...form,actions:e.target.value})}/></Field>
    <Field label="Mentor"><select className={inputCls} value={form.mentor} onChange={e=>setForm({...form,mentor:e.target.value})}><option>Prof. Rahul Mehta</option><option>Dr. Priya Sharma</option><option>Prof. Neha Kulkarni</option></select></Field>
    <Field label="Review date" error={error}><input className={inputCls} value={form.reviewDate} onChange={e=>setForm({...form,reviewDate:e.target.value})} placeholder="Jan 10, 2027"/></Field></div>
    <div className="mt-6 flex justify-end gap-2"><Btn onClick={()=>set({supportStudentId:null})}>Cancel</Btn>
    <Btn variant="primary" onClick={()=>{const r=supportPlanSchema.safeParse(form);if(!r.success){setError(r.error.issues[0].message);return;}save({studentId:student.id,...form});set({supportStudentId:null});}}>Save plan</Btn></div>
  </DrawerShell>;
}
