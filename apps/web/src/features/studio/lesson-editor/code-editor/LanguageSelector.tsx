"use client";
export default function LanguageSelector({value,onChange}:{value:string;onChange:(v:string)=>void}){
  return <select aria-label="Code language" value={value} onChange={e=>onChange(e.target.value)} className="rounded-[8px] border border-border bg-surface px-2 py-1 text-xs text-ink">
    {["javascript","typescript","python","bash","json","sql"].map(l=><option key={l} value={l}>{l}</option>)}</select>;
}
