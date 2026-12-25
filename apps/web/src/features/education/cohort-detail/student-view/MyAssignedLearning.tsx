"use client";
import {Card,SectionTitle,ProgressBar} from "../components/cohort-ui";
import {useCohortCurriculum} from "../hooks/useCohortCurriculum";
export function MyAssignedLearning(){
  const {current}=useCohortCurriculum();
  return <Card><SectionTitle title="My Assigned Learning" detail={current?`${current.weeks}: ${current.title}`:""}/>
  <ul className="space-y-2">{current?.modules.map((m)=>(<li key={m} className="flex items-center justify-between gap-3 text-sm"><span className="text-ink">{m}</span><ProgressBar value={current.progress}/></li>))}</ul></Card>;
}
