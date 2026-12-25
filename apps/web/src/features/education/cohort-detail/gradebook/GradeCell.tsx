"use client";
import {useState} from "react";
export function GradeCell({value,onSave}:{value:number;onSave:(v:number)=>void}){
  const [editing,setEditing]=useState(false);const [draft,setDraft]=useState(String(value));
  if(!editing)return <button onClick={()=>{setDraft(String(value));setEditing(true);}} className="rounded-lg px-2 py-1 font-medium text-ink hover:bg-pill" title="Edit grade">{value}</button>;
  return <input autoFocus type="number" min={0} max={100} value={draft} onChange={e=>setDraft(e.target.value)}
    onBlur={()=>{const v=Math.min(100,Math.max(0,Number(draft)||0));onSave(v);setEditing(false);}}
    onKeyDown={e=>{if(e.key==="Enter")(e.target as HTMLInputElement).blur();}}
    className="w-16 rounded-lg border border-primary bg-surface px-2 py-1 text-sm text-ink outline-none" aria-label="Grade value"/>;
}
