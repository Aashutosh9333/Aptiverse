"use client";
import {useState} from "react";
import {DialogShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {inviteStudentSchema} from "../validation/cohort.schema";
import {useCohortStore} from "../store/cohort-ui.store";
export function AddStudentsDialog(){
  const open=useCohortStore(s=>s.addStudentsOpen);const set=useCohortStore(s=>s.set);const addStudent=useCohortStore(s=>s.addStudent);const info=useCohortStore(s=>s.info);const mode=useCohortStore(s=>s.mode);
  const [name,setName]=useState("");const [email,setEmail]=useState("");const [error,setError]=useState("");
  if(!open)return null;
  return <DialogShell title="Add Students" onClose={()=>set({addStudentsOpen:false})}>
    <p className="mb-4 text-sm text-muted">Invite by email.{mode==="live"&&info&&info.capacity>0?` ${Math.max(0,info.capacity-info.enrolled)} of ${info.capacity} seats available.`:""}</p>
    <div className="space-y-3"><Field label="Full name"><input className={inputCls} value={name} onChange={e=>setName(e.target.value)}/></Field>
    <Field label="Email" error={error}><input className={inputCls} value={email} onChange={e=>setEmail(e.target.value)} placeholder="student@example.edu"/></Field></div>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({addStudentsOpen:false})}>Cancel</Btn>
    <Btn variant="primary" onClick={()=>{const r=inviteStudentSchema.safeParse({name,email});if(!r.success){setError(r.error.issues[0].message);return;}addStudent(name,email);set({addStudentsOpen:false});setName("");setEmail("");setError("");}}>Send invitation</Btn></div>
  </DialogShell>;
}
