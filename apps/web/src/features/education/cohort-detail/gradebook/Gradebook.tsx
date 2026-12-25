"use client";
import {useState} from "react";
import {Card,SectionTitle,Btn,StatusBadge} from "../components/cohort-ui";
import {GradebookTable} from "./GradebookTable";
import {GradingPolicyEditor} from "./GradingPolicyEditor";
import {GradeRevisionHistory} from "./GradeRevisionHistory";
import {GradePublicationDialog} from "./GradePublicationDialog";
import {useCohortStore} from "../store/cohort-ui.store";
export function Gradebook(){
  const published=useCohortStore(s=>s.gradesPublished);const [open,setOpen]=useState(false);
  return <Card><SectionTitle title="Gradebook" detail="Click a grade to edit · draft grades stay private until released · revisions are logged" action={<span className="flex items-center gap-2">{published?<StatusBadge status="Published"/>:null}<Btn variant="primary" onClick={()=>setOpen(true)}>Release grades</Btn></span>}/>
  <GradebookTable/>
  <div className="mt-6 grid gap-6 lg:grid-cols-2"><GradingPolicyEditor/><div><p className="mb-3 text-sm font-semibold text-ink">Grade revision history</p><GradeRevisionHistory/></div></div>
  <GradePublicationDialog open={open} onClose={()=>setOpen(false)}/></Card>;
}
