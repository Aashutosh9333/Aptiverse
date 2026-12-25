"use client";
import {Card,SectionTitle,StatusBadge,Btn} from "../components/cohort-ui";
import {useCohortAssignments} from "../hooks/useCohortAssignments";
import {useCohortStore} from "../store/cohort-ui.store";
export function UpcomingAssignments(){
  const {assignments}=useCohortAssignments();const set=useCohortStore(s=>s.set);
  return <Card><SectionTitle title="Upcoming Assignments" action={<Btn variant="ghost" onClick={()=>set({tab:"assignments"})}>View all</Btn>}/>
  <ul className="space-y-3">{assignments.filter(a=>a.status==="Published"||a.status==="Scheduled").map(a=>(<li key={a.id} className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-ink">{a.title}</p><p className="text-xs text-muted">Due {a.due} · {a.submitted}/{a.total} submitted</p></div><StatusBadge status={a.status}/></li>))}</ul></Card>;
}
