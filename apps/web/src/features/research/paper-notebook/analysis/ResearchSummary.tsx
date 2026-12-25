"use client";
import {ArrowLeft} from "lucide-react";
import {btn} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
import {KeyFindings} from "./KeyFindings";import {ResearchLimitations} from "./ResearchLimitations";import {ResearchApplications} from "./ResearchApplications";
export function ResearchSummary(){
 const set=useNotebookStore(s=>s.set);
 return <section className="min-w-0 flex-1 overflow-y-auto bg-canvas p-5" aria-label="Research summary">
  <button className={btn} onClick={()=>set({view:"reader"})}><ArrowLeft size={15}/>Back to document</button>
  <div className="mx-auto mt-4 max-w-3xl space-y-5 rounded-2xl border border-border bg-surface p-6">
   <h2 className="font-display text-2xl font-bold text-ink">Research summary</h2>
   <p className="text-sm leading-6 text-muted">Sample summary: the Transformer builds sequence models entirely from attention, removing recurrence and convolutions while improving parallelization and translation quality.</p>
   <KeyFindings/><ResearchLimitations/><ResearchApplications/></div></section>}
