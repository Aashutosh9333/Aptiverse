"use client";
import {Card,SectionTitle,ProgressBar,Avatar,Btn} from "../components/cohort-ui";
import {useCohortStudents} from "../hooks/useCohortStudents";
import {useCohortStore} from "../store/cohort-ui.store";
export function StudentProgressPreview(){
  const students=useCohortStudents();const set=useCohortStore(s=>s.set);
  return <Card><SectionTitle title="Student Progress" detail="Student progress — no public ranking" action={<Btn variant="ghost" onClick={()=>set({tab:"students"})}>Roster</Btn>}/>
  <ul className="space-y-3">{students.slice(0,5).map(s=>(<li key={s.id} className="flex items-center gap-3"><Avatar name={s.name} size="sm"/><span className="flex-1 text-sm text-ink">{s.name}</span><ProgressBar value={s.progress}/></li>))}</ul></Card>;
}
