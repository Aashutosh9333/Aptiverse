"use client";
import {Card,SectionTitle,Btn} from "../components/cohort-ui";
import {AssessmentTable} from "./AssessmentTable";
import {Gradebook} from "../gradebook/Gradebook";
import {useCohortAssessments} from "../hooks/useCohortAssessments";
import {useCohortStore} from "../store/cohort-ui.store";
import {LiveGatedNotice} from "../../shared/components/education-states";
export function CohortAssessments(){
  const assessments=useCohortAssessments();const set=useCohortStore(s=>s.set);const mode=useCohortStore(s=>s.mode);
  return <div className="space-y-5"><SectionTitle title="Assessments & Gradebook" detail="Attempts, evaluation, grades and feedback" action={mode==="demo"?<Btn variant="primary" onClick={()=>set({assessmentId:"new"})}>+ New Assessment</Btn>:undefined}/>
  {mode==="live"?<LiveGatedNotice title="Quiz assessments are not live yet" detail="The gradebook below is live: draft grades, releasing, revisions and history. No sample assessments are shown for signed-in users."/>:<Card><AssessmentTable assessments={assessments}/></Card>}<Gradebook/></div>;
}
