"use client";import {Drawer} from "../components/career-ui";
import {useState} from "react";import {usePrep} from "../store/preparation-ui.store";import type {Suggestion} from "../types/career.types";
import {CoachContextSelector} from "./CoachContextSelector";import {CareerCoachConversation} from "./CareerCoachConversation";
import {CareerSuggestionCard} from "./CareerSuggestionCard";import {ApplySuggestionDialog} from "./ApplySuggestionDialog";
export function CareerCoachDrawer(){const{suggestions,set,aiStatus,mode}=usePrep();const [ctx,setCtx]=useState("Skill Gaps");const [pending,setPending]=useState<Suggestion|null>(null);
 return <Drawer title="AI Career Coach" onClose={()=>set({overlay:null})}><div className="space-y-4">
 <p className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning-strong"><b>Simulation — AI coach unavailable.</b> {aiStatus&&!aiStatus.available?aiStatus.label:"The AI coach is not connected yet (B17); replies below are simulated."} Recommendations need your approval before anything changes.</p>
 <CoachContextSelector value={ctx} onChange={setCtx}/><CareerCoachConversation context={ctx}/>
 <div className="space-y-2"><h4 className="font-semibold text-ink">Suggestions</h4>
 {mode==="live"&&suggestions.length===0&&<p className="text-sm text-muted">No AI suggestions — the coach is unavailable, so nothing here is generated from your data.</p>}{suggestions.map(s=><CareerSuggestionCard key={s.id} suggestion={s} onApply={()=>setPending(s)}/>)}</div></div>
 {pending&&<ApplySuggestionDialog suggestion={pending} onClose={()=>setPending(null)}/>}</Drawer>}
