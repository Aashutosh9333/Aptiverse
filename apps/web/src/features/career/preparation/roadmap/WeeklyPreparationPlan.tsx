"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function WeeklyPreparationPlan(){const tasks=usePrep(s=>s.tasks);const mode=usePrep(s=>s.mode);const days=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
 return <section className={card}><h3 className="font-display font-bold text-ink">Weekly Preparation Plan</h3>
 <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{days.map(d=>{const list=tasks.filter(t=>t.day===d);return <div key={d} className="rounded-xl bg-surface-subtle p-3">
  <p className="text-sm font-semibold text-ink">{d}{d===(mode==="live"?["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date().getDay()]:"Thu")?" · Today":""}</p>
  {list.length?list.map(t=><p key={t.id} className={"mt-1 text-xs "+(t.done?"text-muted line-through":"text-ink")}>{t.title} {t.minutes?` (${t.minutes}m)`:""}</p>):<p className="mt-1 text-xs text-muted">No tasks scheduled</p>}
 </div>})}</div></section>}
