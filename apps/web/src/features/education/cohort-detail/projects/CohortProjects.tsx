"use client";
import {Card,SectionTitle} from "../components/cohort-ui";
import {ProjectAssignmentCard} from "./ProjectAssignmentCard";
import {ProjectSubmissionTable} from "./ProjectSubmissionTable";
import {ProjectTeamManagement} from "./ProjectTeamManagement";
import {LiveGatedNotice} from "../../shared/components/education-states";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortProjects(){
  const projects=useCohortStore(s=>s.projects);const mode=useCohortStore(s=>s.mode);
  if(mode==="live")return <div className="space-y-5"><SectionTitle title="Engineering Projects" detail="Individual projects, teams, milestones and submissions"/><LiveGatedNotice title="Team projects are not live yet" detail="Project teams and milestones arrive in a later phase. Cohort assignments, submissions and grading are live under Assignments. No sample projects are shown for signed-in users."/></div>;
  return <div className="space-y-5"><SectionTitle title="Engineering Projects" detail="Individual projects, teams, milestones and submissions"/>
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{projects.map(p=>(<ProjectAssignmentCard key={p.id} project={p}/>))}</div>
  <ProjectTeamManagement/>
  <Card><SectionTitle title="Project Submissions"/><ProjectSubmissionTable/></Card></div>;
}
