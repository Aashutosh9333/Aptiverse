"use client";
import {inputCls,Btn} from "../components/cohort-ui";
export function AssignmentFilters({status,setStatus,view,setView}:{status:string;setStatus:(v:string)=>void;view:string;setView:(v:"table"|"board")=>void}){
  return <div className="flex flex-wrap items-center gap-2"><select aria-label="Assignment status" className={`${inputCls} max-w-44`} value={status} onChange={e=>setStatus(e.target.value)}><option>All statuses</option><option>Published</option><option>Scheduled</option><option>Closed</option><option>Draft</option></select>
  <Btn variant={view==="table"?"soft":"default"} onClick={()=>setView("table")}>Table</Btn><Btn variant={view==="board"?"soft":"default"} onClick={()=>setView("board")}>Board</Btn></div>;
}
