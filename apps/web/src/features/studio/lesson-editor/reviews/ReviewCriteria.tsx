"use client";
import { useState } from "react";
const CRITERIA=["Technical accuracy","Code examples run as shown","Objectives match content","Accessibility of media","Exercise tests are fair"];
export default function ReviewCriteria(){
  const [done,setDone]=useState<boolean[]>(CRITERIA.map(()=>false));
  return <div><h3 className="font-semibold text-ink">Review criteria</h3>
    <ul className="mt-2 space-y-2">{CRITERIA.map((c,i)=><li key={c} className="flex items-center gap-2 text-sm text-ink">
      <input type="checkbox" checked={done[i]} onChange={()=>setDone(done.map((d,j)=>j===i?!d:d))} aria-label={c}/>{c}</li>)}</ul>
    <p className="mt-2 text-xs text-muted">{done.filter(Boolean).length} of {CRITERIA.length} checked</p></div>;
}
