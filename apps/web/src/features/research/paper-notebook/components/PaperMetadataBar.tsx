"use client";
import {CheckCircle2,Cloud} from "lucide-react";
import {useNotebookStore} from "../store/notebook-ui.store";
import {useReadingSession} from "../hooks/useReadingSession";
export function PaperMetadataBar(){
 const{annotations,notes,saved}=useNotebookStore();const{progress}=useReadingSession();
 return <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
  <span className="font-semibold text-primary">{progress}% reading progress</span>
  <span className="text-muted">{annotations.length} annotations</span>
  <span className="text-muted">{notes.length} notes</span>
  <span className="inline-flex items-center gap-1 rounded-full bg-pill px-2.5 py-0.5 text-xs font-semibold text-primary-strong"><span className="h-1.5 w-1.5 rounded-full bg-primary"/>Reading</span>
  <span className="inline-flex items-center gap-1 text-success-strong">{saved==="All changes saved"?<CheckCircle2 size={14}/>:<Cloud size={14}/>}{saved}</span>
  <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning-strong">Sample document</span></div>}
