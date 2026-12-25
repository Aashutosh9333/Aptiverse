"use client";import {card,Badge} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function ReadinessChecklist(){const{checklist,checklistDone,toggleIn,set,mode}=usePrep();
 return <section className={card}><div className="flex justify-between"><h3 className="font-display font-bold text-ink">Career Preparation Checklist</h3>
 <button className="text-xs font-medium text-primary" onClick={()=>set({tab:"portfolio"})}>View Complete Checklist</button></div>
 {checklist.length===0&&<p className="mt-3 text-sm text-muted">No milestones yet.</p>}<div className="mt-3 space-y-2">{checklist.map(c=>{const done=checklistDone.includes(c.label);return <label key={c.label} className="flex cursor-pointer items-center gap-2 text-sm">
  <input type="checkbox" checked={done} disabled={mode==="live"} onChange={()=>toggleIn("checklistDone",c.label)} className="accent-[var(--primary-filled)]"/>
  <span className="flex-1 text-ink">{c.label}</span><Badge tone={done?"bg-success-soft text-success-strong":c.status==="Pending"?"bg-surface-subtle text-muted":"bg-pill text-primary-strong"}>{done?"Completed":c.status}</Badge></label>})}</div></section>}
