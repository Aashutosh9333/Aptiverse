"use client";import {btn,card,Badge} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";import {usePreparationTasks} from "../hooks/usePreparationTasks";
export function DailyPreparationPlan(){const set=usePrep(s=>s.set);const{tasks,toggleTask}=usePreparationTasks();
 return <section className={card}><div className="flex justify-between"><h3 className="font-display font-bold text-ink">Daily Preparation Tasks</h3>
 <button className={btn} onClick={()=>set({overlay:"task"})}>+ Add Task</button></div>
 {tasks.length===0&&<p className="mt-3 text-sm text-muted">No tasks yet — add your first preparation task.</p>}<div className="mt-3 space-y-2">{tasks.map(t=><label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-border p-3 text-sm">
  <input type="checkbox" checked={t.done} onChange={()=>toggleTask(t.id)} className="accent-[var(--primary-filled)]"/>
  <span className={"flex-1 "+(t.done?"text-muted line-through":"text-ink")}>{t.title}</span><Badge>{t.day}</Badge><span className="text-xs text-muted">{t.minutes?t.minutes+"m · ":""}{t.area}</span></label>)}</div></section>}
