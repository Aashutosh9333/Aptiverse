"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
const items=["Clarify requirements","Estimate scale","API design","Data model","Caching strategy","Failure modes","Trade-offs explained"];
export function DesignReviewChecklist(){const{designDone,toggleIn}=usePrep();
 return <section className={card}><h4 className="font-semibold text-ink">Design Review Checklist</h4><div className="mt-2 space-y-2">
 {items.map(i=><label key={i} className="flex cursor-pointer gap-2 text-sm text-ink">
 <input type="checkbox" checked={designDone.includes(i)} onChange={()=>toggleIn("designDone",i)} className="accent-[var(--primary-filled)]"/>{i}</label>)}</div></section>}
