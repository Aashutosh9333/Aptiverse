"use client";
import {CohortKPICards} from "./CohortKPICards";
import {ProgramRoadmap} from "./ProgramRoadmap";
import {LearningActivityChart} from "./LearningActivityChart";
import {UpcomingAssignments} from "./UpcomingAssignments";
import {StudentProgressPreview} from "./StudentProgressPreview";
import {CohortInformation} from "./CohortInformation";
import {TeachingTeam} from "./TeachingTeam";
import {AttentionCenter} from "./AttentionCenter";
import {UpcomingDeadlines} from "./UpcomingDeadlines";
import {AnnouncementPreview} from "./AnnouncementPreview";
import {AttendancePanel,CompletionPanel} from "../components/LiveCohortPanels";
export function CohortOverview(){
  return <div className="space-y-5"><CohortKPICards/>
  <div className="grid gap-5 xl:grid-cols-[1fr_340px]"><div className="space-y-5"><ProgramRoadmap/><LearningActivityChart/>
  <div className="grid gap-5 lg:grid-cols-2"><UpcomingAssignments/><StudentProgressPreview/></div></div>
  <div className="space-y-5"><CohortInformation/><TeachingTeam/><AttentionCenter/><UpcomingDeadlines/><AnnouncementPreview/></div></div><div className="grid gap-5 lg:grid-cols-2"><AttendancePanel/><CompletionPanel/></div></div>;
}
