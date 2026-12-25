"use client";import {card} from "../components/career-ui";
import {heatClass} from "../utils/career.utils";import {usePrep} from "../store/preparation-ui.store";
export function PreparationHeatmap(){const activity=usePrep(s=>s.activity);const mode=usePrep(s=>s.mode);const cells=mode==="live"?activity.map(a=>a.hours):Array.from({length:56},(_,i)=>(i*7)%5===0?0:((i*3)%4)+0.5);
 return <section className={card}><h4 className="font-semibold text-ink">Preparation Heatmap</h4>
 <p className="text-sm text-muted">{mode==="live"?"Recent recorded career activity":"Last 8 weeks (demo)"}</p>
 <div className="mt-3 grid max-w-lg grid-cols-7 gap-1.5">{cells.map((v,i)=><div key={i} title={v+"h"} className={"h-6 rounded-md "+heatClass(v)}/>)}</div></section>}
