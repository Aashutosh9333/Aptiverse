"use client";
import {Card,SectionTitle,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function UpcomingDeadlines(){
  const events=useCohortStore(s=>s.events);const set=useCohortStore(s=>s.set);
  return <Card><SectionTitle title="Upcoming Deadlines" action={<Btn variant="ghost" onClick={()=>set({tab:"calendar"})}>Calendar</Btn>}/>
  <ul className="space-y-3">{events.slice(0,4).map(e=>(<li key={e.id}><p className="text-sm font-medium text-ink">{e.title}</p><p className="text-xs text-muted">{e.date} · {e.kind} · {e.detail}</p></li>))}</ul></Card>;
}
