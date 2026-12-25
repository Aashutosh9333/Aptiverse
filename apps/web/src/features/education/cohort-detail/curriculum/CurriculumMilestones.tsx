"use client";
import {Card,SectionTitle} from "../components/cohort-ui";
export function CurriculumMilestones(){
  const items=[["Week 18","PostgreSQL phase assessment","Dec 29, 2026"],["Week 19","Capstone teams locked","Jan 5, 2027"],["Week 22","Capstone feature freeze","Jan 30, 2027"],["Week 24","Demo day + deployment review","Feb 10, 2027"]];
  return <Card><SectionTitle title="Curriculum Milestones"/><ul className="space-y-3">{items.map(([w,t,d])=>(<li key={t} className="flex gap-3 text-sm"><span className="w-16 shrink-0 font-semibold text-primary-strong">{w}</span><span className="text-ink">{t}<span className="block text-xs text-muted">{d}</span></span></li>))}</ul></Card>;
}
