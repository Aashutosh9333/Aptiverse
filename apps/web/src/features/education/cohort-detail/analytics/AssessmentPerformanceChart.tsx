"use client";
import {Card,SectionTitle,BarRows} from "../components/cohort-ui";
import {useCohortAssessments} from "../hooks/useCohortAssessments";
export function AssessmentPerformanceChart(){
  const assessments=useCohortAssessments().filter(a=>a.average>0);
  return <Card><SectionTitle title="Assessment Performance" detail="Cohort average %"/><BarRows rows={assessments.map(a=>({label:a.title.slice(0,26),value:a.average,suffix:"%"}))} max={100}/></Card>;
}
