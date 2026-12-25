"use client";
import {Card,SectionTitle,Avatar,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function TeachingTeam(){
  const set=useCohortStore(s=>s.set);const teachingTeam=useCohortStore(s=>s.teachingTeam);
  return <Card><SectionTitle title="Teaching Team" action={<Btn variant="ghost" onClick={()=>set({teachingTeamOpen:true})}>Manage</Btn>}/>
  <ul className="space-y-3">{teachingTeam.map(m=>(<li key={m.name} className="flex items-center gap-3"><Avatar name={m.name}/><div><p className="text-sm font-medium text-ink">{m.name}</p><p className="text-xs text-muted">{m.role} · {m.load}</p></div></li>))}</ul></Card>;
}
