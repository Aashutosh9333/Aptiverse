"use client";
import {useState} from "react";
import {Card,EmptyState,Btn} from "../components/cohort-ui";
import {StudentFilters} from "./StudentFilters";
import {StudentRosterCard} from "./StudentRosterCard";
import {StudentProgressTable} from "./StudentProgressTable";
import {useCohortStudents} from "../hooks/useCohortStudents";
import {useCohortStore} from "../store/cohort-ui.store";
export function StudentRoster(){
  const students=useCohortStudents();const set=useCohortStore(s=>s.set);
  const [query,setQuery]=useState("");const [status,setStatus]=useState("All statuses");const [view,setView]=useState<"table"|"grid">("table");
  const filtered=students.filter(s=>(status==="All statuses"||s.status===status)&&(s.name.toLowerCase().includes(query.toLowerCase())||s.roll.toLowerCase().includes(query.toLowerCase())));
  return <Card><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><StudentFilters query={query} setQuery={setQuery} status={status} setStatus={setStatus}/>
  <span className="flex gap-2"><Btn variant={view==="table"?"soft":"default"} onClick={()=>setView("table")}>Table</Btn><Btn variant={view==="grid"?"soft":"default"} onClick={()=>setView("grid")}>Grid</Btn></span></div>
  <p className="mb-3 text-xs text-muted">Showing {filtered.length} representative students of 64 enrolled (roster).</p>
  {filtered.length===0?<EmptyState title="No students match" detail="Try clearing the search or status filter."/>:
   view==="table"?<StudentProgressTable students={filtered}/>:
   <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(s=>(<StudentRosterCard key={s.id} student={s} onOpen={()=>set({studentId:s.id})}/>))}</div>}
  </Card>;
}
