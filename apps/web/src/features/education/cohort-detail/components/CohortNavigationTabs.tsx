"use client";
import {useCohortStore} from "../store/cohort-ui.store";
import type {CohortTab} from "../types/cohort.types";
const tabs:{id:CohortTab;label:string}[]=[["overview","Overview"],["students","Students"],["curriculum","Curriculum"],["assignments","Assignments"],["projects","Projects"],["assessments","Assessments"],["reviews","Reviews"],["research","Research"],["discussions","Discussions"],["calendar","Calendar"],["analytics","Analytics"],["settings","Settings"]].map(([id,label])=>({id:id as CohortTab,label}));
export function CohortNavigationTabs(){
  const tab=useCohortStore(s=>s.tab);const set=useCohortStore(s=>s.set);
  return <nav aria-label="Cohort sections" className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
    {tabs.map(t=>(<button key={t.id} onClick={()=>set({tab:t.id,viewState:"ready"})} aria-current={tab===t.id?"page":undefined} className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium ${tab===t.id?"border-primary-filled text-primary-strong":"border-transparent text-muted hover:text-ink"}`}>{t.label}</button>))}
  </nav>;
}
