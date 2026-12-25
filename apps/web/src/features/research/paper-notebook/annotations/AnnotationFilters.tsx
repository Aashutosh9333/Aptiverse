"use client";
export function AnnotationFilters({value,onChange}:{value:string;onChange:(v:string)=>void}){
 return <div className="flex flex-wrap gap-1.5">{["All","yellow","green","blue","purple","pink"].map(f=>
  <button key={f} onClick={()=>onChange(f)} className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${value===f?"bg-primary-filled text-white":"bg-surface-subtle text-muted hover:text-ink"}`}>{f}</button>)}</div>}
