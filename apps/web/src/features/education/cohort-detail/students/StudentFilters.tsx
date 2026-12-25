"use client";
import {inputCls} from "../components/cohort-ui";
export function StudentFilters({query,setQuery,status,setStatus}:{query:string;setQuery:(v:string)=>void;status:string;setStatus:(v:string)=>void}){
  return <div className="flex flex-wrap gap-2"><input aria-label="Search students" className={`${inputCls} max-w-xs`} placeholder="Search name or roll…" value={query} onChange={e=>setQuery(e.target.value)}/>
  <select aria-label="Status filter" className={`${inputCls} max-w-44`} value={status} onChange={e=>setStatus(e.target.value)}><option>All statuses</option><option>Active</option><option>At risk</option><option>Invited</option><option>On leave</option></select></div>;
}
