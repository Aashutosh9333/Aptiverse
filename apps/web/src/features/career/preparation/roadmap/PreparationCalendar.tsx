"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";import {heatClass} from "../utils/career.utils";
export function PreparationCalendar(){const activity=usePrep(s=>s.activity);const mode=usePrep(s=>s.mode);const cells=mode==="live"?activity.map(a=>a.hours):[...activity.map(a=>a.hours),3,2,4,1,3,0,2,4,3,2,1,3,4,2,3,1,0,2,3,4,2];
 return <section className={card}><h3 className="font-display font-bold text-ink">Preparation Calendar</h3>
 <p className="text-sm text-muted">{mode==="live"?"Recent recorded career activity · darker = more activity":"Last 4 weeks · darker = more recorded preparation (demo)"}</p>
 <div className="mt-3 grid max-w-md grid-cols-7 gap-1.5">{cells.map((v,i)=><div key={i} title={v+"h"} className={"h-7 rounded-md "+heatClass(v)}/>)}</div></section>}
