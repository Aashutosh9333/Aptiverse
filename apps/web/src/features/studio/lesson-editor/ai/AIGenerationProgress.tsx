"use client";
const STEPS=["Reading lesson context","Drafting sections","Adding checks"];
export default function AIGenerationProgress({step}:{step:number}){
  if(!step) return null;
  return <ol className="space-y-1.5 text-sm">{STEPS.map((label,i)=>
    <li key={label} className={i<step?"text-success-strong":"text-muted"}>{i<step?"✓":"○"} {label}…</li>)}</ol>;
}
