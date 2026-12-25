"use client";
import {Card,SectionTitle} from "../components/cohort-ui";
import {useCohortAnalytics} from "../hooks/useCohortAnalytics";
export function LearningActivityChart(){
  const {activity}=useCohortAnalytics();const max=Math.max(1,...activity.map(a=>Math.max(a.active,a.done)));
  return <Card><SectionTitle title="Cohort Learning Activity" detail="Active students and assignments completed"/>
    <div className="flex h-44 items-end gap-6 px-2">{activity.map(a=>(<div key={a.week} className="flex flex-1 flex-col items-center gap-2">
      <div className="flex h-32 items-end gap-1.5"><div className="w-5 rounded-t bg-primary-filled" style={{height:`${(a.active/max)*100}%`}} title={`${a.active} active`}/><div className="w-5 rounded-t bg-accent-purple" style={{height:`${(a.done/max)*100}%`}} title={`${a.done} completed`}/></div>
      <span className="text-xs text-muted">{a.week}</span></div>))}</div>
    <p className="mt-3 flex gap-4 text-xs text-muted"><span>■ Active students</span><span>■ Completing assignments</span></p></Card>;
}
