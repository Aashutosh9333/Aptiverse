"use client";
import {Card,StatusBadge} from "../components/cohort-ui";
import {ModuleProgress} from "./ModuleProgress";
import type {Phase} from "../types/cohort.types";
export function CourseProgressCard({phase}:{phase:Phase}){
  return <Card className={phase.state==="Current phase"?"border-primary":""}><div className="flex items-center justify-between gap-2"><p className="font-display font-bold text-ink">{phase.weeks}: {phase.title}</p><StatusBadge status={phase.state}/></div>
  <ul className="mt-3 divide-y divide-border">{phase.modules.map((m,i)=>(<ModuleProgress key={m} module={m} progress={phase.state==="Completed phase"?100:phase.state==="Upcoming"?0:Math.max(0,phase.progress-i*18)}/>))}</ul></Card>;
}
