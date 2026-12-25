"use client";import {card,Badge} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function PreparationActivityChart(){const activity=usePrep(s=>s.activity);const mode=usePrep(s=>s.mode);const total=activity.reduce((a,b)=>a+b.hours,0);return <section className={card}><div className="flex justify-between"><div>
 <h3 className="font-display text-lg font-bold text-ink">Preparation Activity</h3><p className="text-sm text-muted">{mode==="live"?`Recent activity · ${total} recorded actions`:"This Week · 12.5 hours recorded · 20h weekly goal"}</p></div><Badge>Target: 3h / day</Badge></div>
 <div className="mt-5 flex h-36 items-end gap-3">{activity.map(a=><div key={a.day} className="flex flex-1 flex-col items-center gap-1">
  <span className="text-xs text-muted">{mode==="live"?a.hours:(a.hours?a.hours+"h":"0h")}</span>
  <div className="w-full max-w-10 rounded-t-lg bg-primary" style={{height:`${Math.max(4,a.hours*28)}px`}}/>
  <span className="text-xs text-muted">{a.day}</span></div>)}</div>
 <p className="mt-2 text-right text-xs text-muted">{mode==="live"?"Daily recorded career activity":"3h target · Fri–Sun are future days in this demo"}</p></section>}
