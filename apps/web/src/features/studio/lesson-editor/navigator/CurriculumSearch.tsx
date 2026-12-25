"use client";
export default function CurriculumSearch({value,onChange}:{value:string;onChange:(v:string)=>void}){
  return <input aria-label="Find a lesson" placeholder="⌕  Find a lesson…" value={value} onChange={e=>onChange(e.target.value)} className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"/>;
}
