"use client";
export function SuggestedQuestions({onAsk}:{onAsk:(q:string)=>void}){
 const qs=["Explain scaled dot-product attention","Why divide by √dk?","Summarize Section 3","How can I implement this?"];
 return <div className="flex flex-wrap gap-1.5">{qs.map(q=>
  <button key={q} onClick={()=>onAsk(q)} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong hover:bg-surface-subtle">{q}</button>)}</div>}
