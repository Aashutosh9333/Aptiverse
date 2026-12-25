"use client";
import {Card,SectionTitle,StatusBadge} from "../components/cohort-ui";
import {useCohortAssessments} from "../hooks/useCohortAssessments";
export function MyAssessments(){
  const assessments=useCohortAssessments();
  return <Card><SectionTitle title="My Assessments"/>
  <ul className="space-y-3">{assessments.map(a=>(<li key={a.id} className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-ink">{a.title}</p><p className="text-xs text-muted">{a.date} · {a.kind}</p></div><StatusBadge status={a.status}/></li>))}</ul></Card>;
}
