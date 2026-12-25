"use client";
import {useEffect,useState} from "react";
import {DialogShell,Field,inputCls,Btn} from "./cohort-ui";
import {settingsSchema} from "../validation/cohort.schema";
import {useCohort} from "../hooks/useCohort";
import {useCohortStore} from "../store/cohort-ui.store";
export function EditCohortDialog(){
  const open=useCohortStore(s=>s.editCohortOpen);const set=useCohortStore(s=>s.set);const updateCohortDetails=useCohortStore(s=>s.updateCohortDetails);
  const {cohort}=useCohort();
  const [name,setName]=useState(cohort.name);const [capacity,setCapacity]=useState(cohort.capacity);const [error,setError]=useState("");
  useEffect(()=>{if(open){setName(cohort.name);setCapacity(cohort.capacity);}},[open,cohort.name,cohort.capacity]);
  if(!open)return null;
  return <DialogShell title="Edit Cohort Details" onClose={()=>set({editCohortOpen:false})}>
    <div className="space-y-3"><Field label="Cohort name"><input className={inputCls} value={name} onChange={e=>setName(e.target.value)}/></Field>
    <Field label="Capacity" error={error}><input type="number" className={inputCls} value={capacity} onChange={e=>setCapacity(Number(e.target.value))}/></Field></div>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({editCohortOpen:false})}>Cancel</Btn>
    <Btn variant="primary" onClick={()=>{const r=settingsSchema.safeParse({name,capacity});if(!r.success){setError(r.error.issues[0].message);return;}updateCohortDetails(name.trim(),capacity);set({editCohortOpen:false});}}>Save</Btn></div>
  </DialogShell>;
}
