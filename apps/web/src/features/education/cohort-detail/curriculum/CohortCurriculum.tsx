"use client";
import {Card,SectionTitle,Btn} from "../components/cohort-ui";
import {CurriculumTree} from "./CurriculumTree";
import {CourseProgressCard} from "./CourseProgressCard";
import {CurriculumMilestones} from "./CurriculumMilestones";
import {useCohortCurriculum} from "../hooks/useCohortCurriculum";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortCurriculum(){
  const {phases}=useCohortCurriculum();const set=useCohortStore(s=>s.set);
  return <div className="space-y-5"><SectionTitle title="Curriculum Management" detail="Assigned curriculum items, phases and progress" action={<Btn variant="primary" onClick={()=>set({assignCurriculumOpen:true})}>Assign Curriculum</Btn>}/>
  <div className="grid gap-5 xl:grid-cols-[320px_1fr]"><div className="space-y-5"><Card><SectionTitle title="Curriculum Tree"/><CurriculumTree/></Card><CurriculumMilestones/></div>
  <div className="grid gap-4 lg:grid-cols-2">{phases.map(p=>(<CourseProgressCard key={p.title} phase={p}/>))}</div></div></div>;
}
