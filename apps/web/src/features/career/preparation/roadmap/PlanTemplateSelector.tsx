"use client";
export function PlanTemplateSelector({value,onChange}:{value:number;onChange:(n:number)=>void}){return <div className="grid grid-cols-4 gap-2">
 {[30,60,90,120].map(d=><button key={d} type="button" onClick={()=>onChange(d)} className={"rounded-xl border p-3 text-sm "+(value===d?"border-primary bg-pill font-bold text-ink":"border-border text-ink")}>{d} days</button>)}</div>}
