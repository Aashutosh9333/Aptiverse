"use client";
export function DiagramExplanation(){
 const steps=[["Query (Q)","What this position is looking for"],["Key (K)","What each position advertises"],["MatMul QK^T","Similarity scores between query and keys"],["Scale 1/√dk","Keeps scores in a stable range"],["Softmax","Turns scores into weights summing to 1"],["MatMul with V","Weighted sum of values"],["Output","Context-aware representation"]];
 return <div className="space-y-3"><h3 className="font-display text-lg font-bold text-ink">Figure 2 explained</h3>
  <p className="text-sm text-muted">Scaled Dot-Product Attention — conceptual flow, left to right.</p>
  <ol className="space-y-2">{steps.map(([t,d],i)=><li key={t} className="flex gap-3 rounded-xl border border-border bg-surface p-3">
   <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pill text-xs font-bold text-primary-strong">{i+1}</span>
   <span><strong className="text-sm text-ink">{t}</strong><span className="block text-sm text-muted">{d}</span></span></li>)}</ol></div>}
