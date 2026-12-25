"use client";
import {Copy} from "lucide-react";
import {sampleCode} from "../data/notebook.mock";
import {btn} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
export function ImplementationAssistant(){
 const notify=useNotebookStore(s=>s.notify);
 return <div className="space-y-3"><h3 className="font-display text-lg font-bold text-ink">Code implementation</h3>
  <p className="text-sm text-muted">Educational TypeScript sample of scaled dot-product attention.</p>
  <pre className="overflow-x-auto rounded-xl bg-code-surface p-4 font-mono text-xs leading-5 text-syntax-string">{sampleCode}</pre>
  <button className={btn} onClick={()=>{navigator.clipboard?.writeText(sampleCode);notify("Code copied")}}><Copy size={15}/>Copy code</button></div>}
