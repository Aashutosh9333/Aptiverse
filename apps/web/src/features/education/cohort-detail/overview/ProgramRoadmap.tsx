"use client";
import {Card,SectionTitle,Btn,EmptyState} from "../components/cohort-ui";
import {useCohortCurriculum} from "../hooks/useCohortCurriculum";
import {useCohortStore} from "../store/cohort-ui.store";
export function ProgramRoadmap(){
  const {phases}=useCohortCurriculum();const set=useCohortStore(s=>s.set);
  const info=useCohortStore(s=>s.info);const mode=useCohortStore(s=>s.mode);
  const students=useCohortStore(s=>s.students);
  const avgProgress=students.length?Math.round(students.reduce((a,s)=>a+s.progress,0)/students.length):0;
  const schedule=info&&info.durationWeeks>0?Math.min(100,Math.round((info.currentWeek/info.durationWeeks)*100)):0;
  return <Card><SectionTitle title="Program Roadmap" detail={mode==="live"?(info?.learningPath??"Assigned curriculum"):"24-week Full-Stack Engineering Program"} action={<Btn variant="ghost" onClick={()=>set({tab:"curriculum"})}>View Full Curriculum</Btn>}/>
    {mode==="live"&&info&&info.durationWeeks>0?<div className="rounded-2xl bg-pill p-4"><div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink"><strong>Week {info.currentWeek} of {info.durationWeeks}</strong><span>Program schedule progress: <strong>{schedule}%</strong></span><span>Average student learning progress: <strong className="text-primary-strong">{avgProgress}%</strong></span></div>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-primary-filled" style={{width:`${schedule}%`}}/></div></div>
    :mode==="demo"?<div className="rounded-2xl bg-pill p-4"><div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink"><strong>Week 17 of 24</strong><span>Program schedule progress: <strong>71%</strong></span><span>Average student learning progress: <strong className="text-primary-strong">76%</strong></span></div>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-primary-filled" style={{width:"71%"}}/></div></div>:null}
    {phases.length===0?<div className="mt-4"><EmptyState title="No curriculum assigned yet" detail="Assign curriculum from the Curriculum tab to build the roadmap."/></div>
    :<div className="mt-4 grid gap-3 sm:grid-cols-2">{phases.map(p=>(<div key={p.title} className={`rounded-2xl border p-4 ${p.state==="Current phase"?"border-primary bg-pill":"border-border"}`}>
      <p className="flex items-center gap-2 text-sm font-medium text-ink"><span aria-hidden>{p.state==="Completed phase"?"✓":p.state==="Current phase"?"◉":"◷"}</span>{p.weeks}: {p.title}</p>
      <p className={`mt-1 pl-6 text-xs ${p.state==="Current phase"?"text-primary-strong":"text-muted"}`}>{p.state}</p></div>))}</div>}
  </Card>;
}
