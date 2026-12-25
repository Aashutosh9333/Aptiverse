"use client";
// Student-facing cohort view. Live mode: the server returns only this
// student's progress, submissions, released grades and attendance;
// instructor controls are hidden by role. Demo preview keeps the
// labelled role toggle.
import {Card,SectionTitle,Btn,SampleBadge} from "../components/cohort-ui";
import {MyAssignedLearning} from "./MyAssignedLearning";
import {MyAssignments} from "./MyAssignments";
import {MyAssessments} from "./MyAssessments";
import {MyAcademicFeedback} from "./MyAcademicFeedback";
import {ProgramRoadmap} from "../overview/ProgramRoadmap";
import {AttendancePanel,CompletionPanel} from "../components/LiveCohortPanels";
import {useCohortStore} from "../store/cohort-ui.store";
export function StudentCohortOverview(){
  const set=useCohortStore(s=>s.set);
  const mode=useCohortStore(s=>s.mode);
  const info=useCohortStore(s=>s.info);
  const myProgress=useCohortStore(s=>s.myProgress);
  const progressValue = myProgress && typeof myProgress.progress === "number" ? myProgress.progress
    : myProgress && typeof myProgress.completion === "number" ? myProgress.completion : null;
  if(mode==="live")return <div className="space-y-5">
    <Card><SectionTitle title={`My Cohort — ${info?.name??"Cohort"}`} detail="Your learning, assignments, released grades and attendance"/>
    <p className="text-sm text-muted">{info&&info.durationWeeks>0?`Week ${info.currentWeek} of ${info.durationWeeks} · `:""}{info?.learningPath??""}{progressValue!==null?` · Your progress ${progressValue}%`:""}. Classmates' grades and support plans are never shown.</p></Card>
    <ProgramRoadmap/>
    <div className="grid gap-5 lg:grid-cols-2"><MyAssignedLearning/><MyAssignments/><MyAcademicFeedback/><AttendancePanel/></div>
    <CompletionPanel/>
  </div>;
  return <div className="space-y-5">
    <Card><SectionTitle title="My Cohort — Full-Stack Engineering CSE 2027" detail="Student-facing view (labelled demo role toggle)" action={<span className="flex items-center gap-2"><SampleBadge>Demo role</SampleBadge><Btn onClick={()=>set({roleView:"staff"})}>Back to staff view</Btn></span>}/>
    <p className="text-sm text-muted">Week 17 of 24 · PostgreSQL &amp; Prisma phase · Your progress 88% (demo preview). Classmates&apos; grades and support plans are never shown.</p></Card>
    <ProgramRoadmap/>
    <div className="grid gap-5 lg:grid-cols-2"><MyAssignedLearning/><MyAssignments/><MyAssessments/><MyAcademicFeedback/></div>
  </div>;
}
