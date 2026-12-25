"use client";
import {useState} from "react";
import {Field,inputCls,Btn} from "../components/cohort-ui";
import {assignmentSchema} from "../validation/cohort.schema";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssignmentCreationWizard({onDone}:{onDone:()=>void}){
  const addAssignment=useCohortStore(s=>s.addAssignment);
  const [step,setStep]=useState(1);const [error,setError]=useState("");
  const [form,setForm]=useState({title:"",type:"Coding",due:"",points:100,instructions:"",phase:"PostgreSQL & Prisma"});
  const upd=(k:string,v:string|number)=>setForm(f=>({...f,[k]:v}));
  return <div>
    <ol className="mb-5 flex gap-2 text-xs font-semibold">{["Details","Instructions","Review"].map((s,i)=>(<li key={s} className={`rounded-full px-3 py-1 ${step===i+1?"bg-primary-filled text-white":"bg-surface-subtle text-muted"}`}>{i+1}. {s}</li>))}</ol>
    {step===1?<div className="space-y-3"><Field label="Title"><input className={inputCls} value={form.title} onChange={e=>upd("title",e.target.value)} placeholder="e.g. Prisma Relations Lab"/></Field>
      <Field label="Type"><select className={inputCls} value={form.type} onChange={e=>upd("type",e.target.value)}><option>Coding</option><option>Lab</option><option>Report</option><option>Project checkpoint</option><option>Proposal</option></select></Field>
      <Field label="Curriculum phase"><select className={inputCls} value={form.phase} onChange={e=>upd("phase",e.target.value)}><option>PostgreSQL & Prisma</option><option>Full-Stack Engineering Project</option><option>Testing, Deployment & System Design</option></select></Field></div>:null}
    {step===2?<div className="space-y-3"><Field label="Instructions"><textarea className={inputCls} rows={5} value={form.instructions} onChange={e=>upd("instructions",e.target.value)} placeholder="What students must build and submit…"/></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Due date"><input className={inputCls} value={form.due} onChange={e=>upd("due",e.target.value)} placeholder="Jan 20, 2027"/></Field>
      <Field label="Points"><input type="number" className={inputCls} value={form.points} onChange={e=>upd("points",Number(e.target.value))}/></Field></div></div>:null}
    {step===3?<div className="rounded-2xl bg-surface-subtle p-4 text-sm text-ink"><p className="font-display font-bold">{form.title||"Untitled assignment"}</p><p className="mt-1 text-muted">{form.type} · {form.phase} · Due {form.due||"—"} · {form.points} pts · 64 students</p><p className="mt-2">{form.instructions}</p></div>:null}
    {error?<p className="mt-3 text-sm text-error-strong">{error}</p>:null}
    <div className="mt-6 flex justify-between"><Btn onClick={()=>step>1?setStep(step-1):onDone()}>{step>1?"Back":"Cancel"}</Btn>
    {step<3?<Btn variant="primary" onClick={()=>setStep(step+1)}>Continue</Btn>:
    <Btn variant="primary" onClick={()=>{const r=assignmentSchema.safeParse(form);if(!r.success){setError(r.error.issues[0].message);return;}addAssignment({...form,status:"Published"});onDone();}}>Publish assignment</Btn>}</div>
  </div>;
}
