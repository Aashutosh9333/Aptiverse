"use client";import {btn,btnPrimary,card,Bar} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";import {CheckCircle2} from "lucide-react";
export function CareerRoadmapPreview(){const set=usePrep(s=>s.set);const stages=usePrep(s=>s.stages);const mode=usePrep(s=>s.mode);
 return <section className={card}><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-display text-lg font-bold text-ink">Your Career Roadmap</h3>
 <p className="text-sm text-muted">{mode==="live"?"Phases generated from your skill gaps":"6 structured stages from core foundations to job offers"}</p></div>
 <div className="flex gap-2"><button className={btn} onClick={()=>set({overlay:"plan"})}>Customize Plan</button>
 <button className={btnPrimary} onClick={()=>set({tab:"roadmap"})}>View Full Roadmap</button></div></div>
 {stages.length===0&&<p className="mt-4 text-sm text-muted">No roadmap yet — create a plan to generate one from your skill gaps.</p>}<div className="mt-4 space-y-2">{stages.map((s,i)=><button key={s.id} onClick={()=>set({tab:"roadmap"})} className="block w-full rounded-xl border border-border p-3 text-left hover:bg-surface-subtle">
  <span className="flex items-center gap-2 text-sm font-semibold text-ink">{s.percent===100?<CheckCircle2 size={18} className="text-success"/>:<span className="flex h-5 w-5 items-center justify-center rounded-full bg-pill text-xs text-primary-strong">{i+1}</span>}{i+1}. {s.title}<span className="ml-auto text-xs text-muted">{s.percent===100?"100% Completed":s.percent+"%"}</span></span>
  <span className="mt-2 block"><Bar value={s.percent} tone={s.percent===100?"bg-success":"bg-primary"}/></span></button>)}</div></section>}
