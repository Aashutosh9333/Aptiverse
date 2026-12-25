"use client";
import {Card,SectionTitle,Avatar,Btn,EmptyState} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function AcademicSupportCenter(){
  const plans=useCohortStore(s=>s.supportPlans);const students=useCohortStore(s=>s.students);const set=useCohortStore(s=>s.set);
  return <Card><SectionTitle title="Academic Support Center" detail="Private support plans — teaching team only"/>
  {plans.length===0?<EmptyState title="No support plans" detail="Create a plan from a student row."/>:
  <ul className="space-y-3">{plans.map(p=>{const s=students.find(x=>x.id===p.studentId);return <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-border p-3"><Avatar name={s?.name??"?"} size="sm"/>
    <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink">{s?.name}</p><p className="truncate text-xs text-muted">{p.goal} · Review {p.reviewDate}</p></div>
    <Btn variant="ghost" onClick={()=>set({supportStudentId:p.studentId})}>Open plan</Btn></li>;})}</ul>}</Card>;
}
