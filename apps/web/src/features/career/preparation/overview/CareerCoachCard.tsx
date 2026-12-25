"use client";import {btnPrimary,card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";import {Sparkles} from "lucide-react";
export function CareerCoachCard(){const set=usePrep(s=>s.set);const aiStatus=usePrep(s=>s.aiStatus);
 return <section className={card}><h3 className="flex items-center gap-2 font-display font-bold text-ink"><Sparkles size={18} className="text-accent-purple"/>AI Career Coach <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning-strong">Simulation</span></h3>
 <p className="mt-1 text-sm text-muted">Get personalized feedback on your skill gaps, resume bullet points, and interview readiness. {aiStatus&&!aiStatus.available?aiStatus.label:"AI coach is not connected yet — this is a simulation."}</p>
 {["Review my Node.js project for senior-level polish","Generate a 2-week DSA sprint for Junior Full-Stack"].map(q=>
  <button key={q} onClick={()=>set({overlay:"coach"})} className="mt-2 block w-full rounded-xl bg-surface-subtle p-3 text-left text-sm text-ink">“{q}”</button>)}
 <button className={btnPrimary+" mt-3 w-full justify-center"} onClick={()=>set({overlay:"coach"})}>Open Career Coach</button></section>}
