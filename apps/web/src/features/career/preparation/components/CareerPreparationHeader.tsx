"use client";import {btn,btnPrimary} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";import {CareerGoalSwitcher} from "../goals/CareerGoalSwitcher";
import {PreparationActionMenu} from "./PreparationActionMenu";import {Sparkles,Pencil,ArrowRight} from "lucide-react";
export function CareerPreparationHeader(){const set=usePrep(s=>s.set);const mode=usePrep(s=>s.mode);
 return <header className="flex flex-wrap items-start justify-between gap-3"><div>
  <h1 className="font-display text-3xl font-bold text-ink">Career Preparation</h1>
  <p className="mt-1 max-w-xl text-muted">Build the skills, portfolio and confidence you need for your next engineering opportunity.</p>
  <p className="mt-1 text-xs text-muted">{mode==="live"?"Your preparation data":"Demo preparation data"} · Learn → Build → Get Reviewed → Prove Skills → Prepare → Apply → Interview</p></div>
  <div className="flex flex-wrap gap-2"><CareerGoalSwitcher/>
   <button className={btn} onClick={()=>set({overlay:"coach"})}><Sparkles size={16}/>AI Career Coach (simulation)</button>
   <button className={btn} onClick={()=>set({overlay:"goal"})}><Pencil size={16}/>Edit Career Goal</button>
   <PreparationActionMenu/>
   <button className={btnPrimary} onClick={()=>set({tab:"roadmap"})}>Continue Preparation<ArrowRight size={16}/></button></div></header>}
