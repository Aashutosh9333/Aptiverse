"use client";
import {Card,SectionTitle,BarRows} from "../components/cohort-ui";
import {useCohortAssignments} from "../hooks/useCohortAssignments";
export function AssignmentCompletionChart(){
  const {assignments}=useCohortAssignments();
  return <Card><SectionTitle title="Assignment Completion"/><BarRows rows={assignments.map(a=>({label:a.title.slice(0,26),value:a.total>0?Math.round((a.submitted/a.total)*100):0,suffix:"%"}))} max={100}/></Card>;
}
