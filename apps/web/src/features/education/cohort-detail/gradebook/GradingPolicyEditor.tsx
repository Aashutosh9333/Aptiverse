"use client";
import {useState} from "react";
import {Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function GradingPolicyEditor(){
  const notify=useCohortStore(s=>s.notify);const mode=useCohortStore(s=>s.mode);
  const [weights,setWeights]=useState({assignments:30,assessments:40,projects:30});
  const total=weights.assignments+weights.assessments+weights.projects;
  return <div className="space-y-3"><p className="text-sm font-semibold text-ink">Grading policy weights</p>
  {(Object.keys(weights) as (keyof typeof weights)[]).map(k=>(<Field key={k} label={`${k} %`}><input type="number" className={inputCls} value={weights[k]} onChange={e=>setWeights({...weights,[k]:Number(e.target.value)})}/></Field>))}
  <p className={`text-sm ${total===100?"text-success-strong":"text-error-strong"}`}>Total: {total}% {total===100?"✓":"— must equal 100%"}</p>
  <Btn variant="primary" disabled={total!==100} onClick={()=>notify(mode==="live"?"Grading policy weights are managed server-side — nothing was saved.":"Grading policy saved (demo preview).")}>Save policy</Btn></div>;
}
