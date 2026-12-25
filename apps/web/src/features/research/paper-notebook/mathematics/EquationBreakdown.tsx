"use client";
import {useState} from "react";
import {attentionWeights} from "../utils/notebook.utils";
import {btn} from "../components/notebook-ui";
import {MathRenderer} from "./MathRenderer";import {EquationSourceReference} from "./EquationSourceReference";
export function EquationBreakdown(){
 const[scores,setScores]=useState([2.0,1.0,0.5]);const[dk,setDk]=useState(4);
 const weights=attentionWeights(scores,dk);
 return <div className="space-y-4">
  <h3 className="font-display text-lg font-bold text-ink">Scaled Dot-Product Attention</h3>
  <p className="text-sm text-muted">Attention Is All You Need · Section 3.2.1</p><MathRenderer/><EquationSourceReference/>
  <p className="text-sm text-ink">Adjust the query–key similarity scores and observe how scaling and softmax change the attention weights.</p>
  {scores.map((s,i)=><label key={i} className="block text-sm text-ink">Key {i+1} similarity: <strong>{s.toFixed(1)}</strong>
   <input type="range" min={-2} max={4} step={0.1} value={s} aria-label={`Key ${i+1} similarity`}
    onChange={e=>setScores(scores.map((v,j)=>j===i?Number(e.target.value):v))} className="w-full accent-primary"/></label>)}
  <label className="block text-sm text-ink">Key dimension (d<sub>k</sub>): <strong>{dk}</strong>
   <input type="range" min={1} max={64} step={1} value={dk} aria-label="Key dimension" onChange={e=>setDk(Number(e.target.value))} className="w-full accent-primary"/></label>
  <div className="space-y-2"><p className="text-sm font-semibold text-ink">Normalized attention weights</p>
   {weights.map((w,i)=><div key={i} className="flex items-center gap-2 text-sm"><span className="w-12 text-muted">Key {i+1}</span>
    <span className="h-3 flex-1 overflow-hidden rounded-full bg-surface-subtle"><span className="block h-full bg-primary transition-all" style={{width:`${w*100}%`}}/></span>
    <strong className="w-14 text-right text-ink">{(w*100).toFixed(1)}%</strong></div>)}
   <p className="text-xs text-muted">Total weight: {(weights.reduce((a,b)=>a+b,0)*100).toFixed(0)}%</p></div>
  <button className={btn} onClick={()=>{setScores([2.0,1.0,0.5]);setDk(4)}}>Reset example</button>
  <p className="rounded-lg bg-warning-soft p-3 text-xs text-warning-strong">Simplified educational calculation of attention weights, not a complete Transformer implementation.</p></div>}
