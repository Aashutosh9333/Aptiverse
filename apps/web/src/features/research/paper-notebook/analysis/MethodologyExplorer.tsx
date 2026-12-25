"use client";
import {ArrowLeft} from "lucide-react";
import {btn} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
export function MethodologyExplorer(){
 const set=useNotebookStore(s=>s.set);
 const rows=[["Architecture","Encoder–decoder, 6 layers each (sample)"],["Attention","Scaled dot-product, 8 heads"],["Training","Adam + warmup, dropout, label smoothing"],["Data","WMT translation corpora"],["Evaluation","BLEU + ablations"]];
 return <section className="min-w-0 flex-1 overflow-y-auto bg-canvas p-5" aria-label="Methodology explorer">
  <button className={btn} onClick={()=>set({view:"reader"})}><ArrowLeft size={15}/>Back to document</button>
  <div className="mx-auto mt-4 max-w-3xl rounded-2xl border border-border bg-surface p-6">
   <h2 className="mb-4 font-display text-2xl font-bold text-ink">Methodology explorer</h2>
   <dl className="divide-y divide-border">{rows.map(([k,v])=><div key={k} className="flex gap-4 py-3">
    <dt className="w-36 shrink-0 text-sm font-semibold text-ink">{k}</dt><dd className="text-sm text-muted">{v}</dd></div>)}</dl>
   <p className="mt-3 text-xs text-muted">Sample methodology outline — confirm exact settings in the original paper.</p></div></section>}
