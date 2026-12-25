"use client";
import {Card,SectionTitle,Btn} from "../components/cohort-ui";
import {useCohort} from "../hooks/useCohort";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortInformation(){
  const {cohort}=useCohort();const set=useCohortStore(s=>s.set);
  const rows:[string,string][]=[["Department",cohort.department],["Academic year",cohort.academicYear],["Semester",String(cohort.semester)],["Duration",`${cohort.durationWeeks} weeks`],["Current week",String(cohort.currentWeek)],["Capacity",`${cohort.capacity} students`],["Enrolled",`${cohort.enrolled} students`],["Available seats",String(cohort.capacity-cohort.enrolled)],["Learning path",cohort.learningPath],["Status",cohort.status]];
  return <Card><SectionTitle title="Cohort Information"/>
    <dl className="space-y-3 text-sm">{rows.map(([k,v])=>(<div key={k} className="flex items-start justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium text-ink">{v}</dd></div>))}</dl>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-subtle"><div className="h-full bg-primary-filled" style={{width:`${(cohort.enrolled/cohort.capacity)*100}%`}}/></div>
    <Btn className="mt-5 w-full" onClick={()=>set({editCohortOpen:true})}>Edit Cohort Details</Btn></Card>;
}
