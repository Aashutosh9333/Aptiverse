"use client";
import {useState} from "react";
import {Card,SectionTitle,Btn,EmptyState} from "../components/cohort-ui";
import {AssignmentFilters} from "./AssignmentFilters";
import {AssignmentTable} from "./AssignmentTable";
import {AssignmentBoard} from "./AssignmentBoard";
import {useCohortAssignments} from "../hooks/useCohortAssignments";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortAssignments(){
  const {assignments}=useCohortAssignments();const set=useCohortStore(s=>s.set);
  const [status,setStatus]=useState("All statuses");const [view,setView]=useState<"table"|"board">("table");
  const filtered=assignments.filter(a=>status==="All statuses"||a.status===status);
  return <div className="space-y-5"><SectionTitle title="Assignment Center" detail="Create, schedule, publish and evaluate assignments" action={<Btn variant="primary" onClick={()=>set({createAssignmentOpen:true})}>+ Create Assignment</Btn>}/>
  <Card><div className="mb-4"><AssignmentFilters status={status} setStatus={setStatus} view={view} setView={setView}/></div>
  {filtered.length===0?<EmptyState title="No assignments" detail="No assignments match this status."/>:
   view==="table"?<AssignmentTable assignments={filtered}/>:<AssignmentBoard assignments={filtered} onOpen={id=>set({assignmentId:id})}/>}</Card></div>;
}
