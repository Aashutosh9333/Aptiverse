"use client";
import {useEffect,useState} from "react";
import {DrawerShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssessmentEditor(){
  const id=useCohortStore(s=>s.assessmentId);const assessments=useCohortStore(s=>s.assessments);const set=useCohortStore(s=>s.set);const save=useCohortStore(s=>s.saveAssessment);
  const existing=assessments.find(x=>x.id===id);
  const [form,setForm]=useState({title:"",kind:"Quiz",date:"",questions:20,maxScore:50});
  useEffect(()=>{if(existing)setForm({title:existing.title,kind:existing.kind,date:existing.date,questions:existing.questions,maxScore:existing.maxScore});},[id]);
  if(!id)return null;
  return <DrawerShell title={existing?"Edit Assessment":"New Assessment"} onClose={()=>set({assessmentId:null})}>
    <div className="space-y-3"><Field label="Title"><input className={inputCls} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></Field>
    <Field label="Kind"><select className={inputCls} value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}><option>Quiz</option><option>Practical</option><option>Exam</option></select></Field>
    <Field label="Date"><input className={inputCls} value={form.date} onChange={e=>setForm({...form,date:e.target.value})} placeholder="Jan 20, 2027"/></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Questions"><input type="number" className={inputCls} value={form.questions} onChange={e=>setForm({...form,questions:Number(e.target.value)})}/></Field>
    <Field label="Max score"><input type="number" className={inputCls} value={form.maxScore} onChange={e=>setForm({...form,maxScore:Number(e.target.value)})}/></Field></div></div>
    <div className="mt-6 flex justify-end gap-2"><Btn onClick={()=>set({assessmentId:null})}>Cancel</Btn>
    <Btn variant="primary" disabled={!form.title||!form.date} onClick={()=>{save({id:existing?.id??`asm-${Date.now()}`,...form,status:existing?.status??"Scheduled",attempts:existing?.attempts??0,average:existing?.average??0});set({assessmentId:null});}}>Save assessment</Btn></div>
  </DrawerShell>;
}
