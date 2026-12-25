"use client";import {btn,btnPrimary,Modal} from "../components/career-ui";
import type {Suggestion} from "../types/career.types";import {usePrep} from "../store/preparation-ui.store";
export function ApplySuggestionDialog({suggestion,onClose}:{suggestion:Suggestion;onClose:()=>void}){const apply=usePrep(s=>s.applySuggestion);
 return <Modal title="Apply Coach Suggestion?" onClose={onClose}><p className="text-sm text-ink"><b>{suggestion.title}</b></p>
 <p className="mt-1 text-sm text-muted">{suggestion.detail}</p>
 <p className="mt-2 text-xs text-muted">AI suggestions are never applied without your approval.</p>
 <div className="mt-4 flex gap-2"><button className={btnPrimary} onClick={()=>{apply(suggestion.id);onClose();}}>Approve &amp; Apply</button>
 <button className={btn} onClick={onClose}>Cancel</button></div></Modal>}
