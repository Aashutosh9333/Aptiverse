"use client";
import {Card,SectionTitle,Btn} from "../components/cohort-ui";
import {ResearchAssignmentCard} from "./ResearchAssignmentCard";
import {ReadingReflectionTable} from "./ReadingReflectionTable";
import {useCohortStore} from "../store/cohort-ui.store";
import {InstitutionResearchPanel} from "../../shared/components/institution-research-panel";
export function CohortResearch(){
  const research=useCohortStore(s=>s.research);const set=useCohortStore(s=>s.set);const mode=useCohortStore(s=>s.mode);const orgId=useCohortStore(s=>s.orgId);const cohortId=useCohortStore(s=>s.cohortId);
  if(mode==="live")return <div className="space-y-5"><SectionTitle title="Research Collections" detail="Cohort research collections — paper metadata only"/><InstitutionResearchPanel orgId={orgId} cohortId={cohortId}/></div>;
  return <div className="space-y-5"><SectionTitle title="Research Assignments" detail="Assigned reading and reflections" action={<Btn variant="primary" onClick={()=>set({assignResearchOpen:true})}>+ Assign Research</Btn>}/>
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{research.map(r=>(<ResearchAssignmentCard key={r.id} item={r}/>))}</div>
  <Card><SectionTitle title="Reading Reflections"/><ReadingReflectionTable/></Card></div>;
}
