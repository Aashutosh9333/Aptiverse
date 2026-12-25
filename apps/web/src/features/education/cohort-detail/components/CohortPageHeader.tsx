"use client";
import Link from "next/link";
import {Btn,SampleBadge} from "./cohort-ui";
import {CohortStatusBadge} from "./CohortStatusBadge";
import {CohortActionMenu} from "./CohortActionMenu";
import {useCohort} from "../hooks/useCohort";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortPageHeader({orgId}:{orgId:string}){
  const {cohort}=useCohort();const set=useCohortStore(s=>s.set);const mode=useCohortStore(s=>s.mode);const teachingTeam=useCohortStore(s=>s.teachingTeam);const roleView=useCohortStore(s=>s.roleView);
  return <header>
    <Link href={`/institutions/${orgId}`} className="text-sm font-medium text-muted hover:text-primary">← All Cohorts</Link>
    <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-3"><h1 className="font-display text-3xl font-bold text-ink">{cohort.name}</h1><CohortStatusBadge status={cohort.status}/>{mode==="demo"?<SampleBadge>Sample cohort</SampleBadge>:null}</div>
        <p className="mt-2 text-sm text-muted">{cohort.code} · {cohort.department} · Semester {cohort.semester}</p>
        <p className="text-sm text-muted">{cohort.start} – {cohort.end} · {cohort.enrolled} Students · {teachingTeam.length} Teaching Members</p>
      </div>
      {roleView==="staff"?<div className="flex flex-wrap gap-2">
        <Btn onClick={()=>set({addStudentsOpen:true})}>Invite Students</Btn>
        <Btn onClick={()=>set({exportOpen:true})}>Export Report</Btn>
        <CohortActionMenu/>
        <Btn variant="primary" onClick={()=>set({createAssignmentOpen:true})}>+ Create Assignment</Btn>
      </div>:null}
    </div>
  </header>;
}
