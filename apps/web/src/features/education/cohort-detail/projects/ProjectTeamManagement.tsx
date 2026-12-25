"use client";
import {SectionTitle,Btn} from "../components/cohort-ui";
import {ProjectTeamCard} from "./ProjectTeamCard";
import {useCohortStore} from "../store/cohort-ui.store";
export function ProjectTeamManagement(){
  const teams=useCohortStore(s=>s.teams);const set=useCohortStore(s=>s.set);
  return <div><SectionTitle title="Project Teams" detail="Individual contribution stays visible inside team work" action={<Btn variant="primary" onClick={()=>set({createTeamOpen:true})}>+ Create Team</Btn>}/>
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{teams.map(t=>(<ProjectTeamCard key={t.id} team={t}/>))}</div></div>;
}
