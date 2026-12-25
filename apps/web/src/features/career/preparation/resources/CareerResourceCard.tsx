"use client";import {card,Badge} from "../components/career-ui";
import type {Resource} from "../types/career.types";import {usePrep} from "../store/preparation-ui.store";
export function CareerResourceCard({resource}:{resource:Resource}){const toggleSaved=usePrep(s=>s.toggleSaved);
 return <div className={card}><p className="flex justify-between font-semibold text-ink">{resource.title}
 <button aria-label="Save resource" onClick={()=>toggleSaved(resource.id)} className="text-primary">{resource.saved?"★":"☆"}</button></p>
 <p className="mt-1 flex gap-2"><Badge>{resource.kind}</Badge><Badge>{resource.level}</Badge><span className="text-xs text-muted">{resource.minutes} min</span></p></div>}
