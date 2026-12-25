"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export default function CompletionRequirements(){
  const s=useLessonEditorStore();
  const toggle=(i:number)=>s.set({doc:{...s.doc,requirements:s.doc.requirements.map((r,j)=>j===i?{...r,done:!r.done}:r)},dirty:true,saveState:"dirty"});
  return <div><h3 className="font-semibold text-ink">Completion Requirements</h3>
    <ul className="mt-2 space-y-2">{s.doc.requirements.map((r,i)=><li key={r.label} className="flex items-center gap-2 text-sm text-ink">
      <input type="checkbox" checked={r.done} onChange={()=>toggle(i)} aria-label={r.label}/><span className="flex-1">{r.label}</span>
      <span className={r.required?"text-primary-strong":"text-muted"}>{r.required?"Required":"Optional"}</span></li>)}</ul></div>;
}
