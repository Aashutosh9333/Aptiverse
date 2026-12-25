"use client";import {useNotebookStore} from "../store/notebook-ui.store";import {ReferenceCard} from "./ReferenceCard";
export function PaperReferences(){
 const refs=useNotebookStore(s=>s.references);
 return <div className="space-y-3"><p className="text-xs text-muted">References explorer — save papers to your P35 library (simulated).</p>
 {refs.map(r=><ReferenceCard key={r.id} r={r}/>)}</div>}
