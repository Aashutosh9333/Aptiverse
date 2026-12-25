"use client";
import {usePrep} from "../store/preparation-ui.store";import type {TabId} from "../types/career.types";
const tabs:[TabId,string][]=[["overview","Overview"],["roadmap","Career Roadmap"],["skills","Skill Gaps"],["resume","Resume Builder"],["portfolio","Portfolio Readiness"],["practice","Technical Practice"],["resources","Career Resources"],["analytics","Progress & Analytics"]];
export function CareerNavigationTabs(){const{tab,set}=usePrep();
 return <nav className="flex gap-1 overflow-x-auto border-b border-border" aria-label="Career preparation">
 {tabs.map(([id,label])=><button key={id} onClick={()=>set({tab:id})} className={"whitespace-nowrap border-b-2 px-3 py-2 text-sm "+(tab===id?"border-primary font-semibold text-primary-strong":"border-transparent text-muted hover:text-ink")}>{label}</button>)}</nav>}
