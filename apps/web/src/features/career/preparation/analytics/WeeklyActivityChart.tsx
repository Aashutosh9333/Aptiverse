"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function WeeklyActivityChart(){const activity=usePrep(s=>s.activity);const mode=usePrep(s=>s.mode);return <section className={card}><h4 className="font-semibold text-ink">Weekly Activity</h4>
 <div className="mt-4 flex h-32 items-end gap-3">{activity.map(a=><div key={a.day} className="flex flex-1 flex-col items-center gap-1">
 <span className="text-xs text-muted">{mode==="live"?a.hours:a.hours+"h"}</span><div className="w-full max-w-10 rounded-t-lg bg-primary" style={{height:`${Math.max(4,a.hours*26)}px`}}/>
 <span className="text-xs text-muted">{a.day}</span></div>)}</div></section>}
