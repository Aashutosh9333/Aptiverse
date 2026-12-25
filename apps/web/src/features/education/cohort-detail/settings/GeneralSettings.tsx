"use client";
import {useEffect,useState} from "react";
import {Card,SectionTitle,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function GeneralSettings(){
  const info=useCohortStore(s=>s.info);const updateCohortDetails=useCohortStore(s=>s.updateCohortDetails);
  const [name,setName]=useState("");const [capacity,setCapacity]=useState(0);
  useEffect(()=>{if(info){setName(info.name);setCapacity(info.capacity);}},[info]);
  return <Card><SectionTitle title="General Settings"/><div className="grid gap-3 sm:grid-cols-2">
  <Field label="Cohort name"><input className={inputCls} value={name} onChange={e=>setName(e.target.value)}/></Field>
  <Field label="Cohort code"><input className={inputCls} value={info?.code??""} readOnly/></Field>
  <Field label="Capacity"><input type="number" className={inputCls} value={capacity} onChange={e=>setCapacity(Number(e.target.value))}/></Field>
  <Field label="Current week"><input className={inputCls} value={info?.currentWeek??""} readOnly/></Field></div>
  <Btn variant="primary" className="mt-4" onClick={()=>updateCohortDetails(name.trim(),capacity)}>Save</Btn></Card>;
}
