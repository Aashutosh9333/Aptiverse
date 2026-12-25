"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn } from "../components/LessonEditorLayout";
export default function MediaLibrary({onPick}:{onPick:(title:string)=>void}){
  const assets=useLessonEditorStore(s=>s.assets);
  return <div><p className="mb-2 text-sm font-semibold text-ink">Media library</p>
    {assets.length===0&&<p className="text-sm text-muted">No assets yet. Upload one to add it here.</p>}
    <div className="space-y-2">{assets.map(m=><div key={m.id} className="flex items-center gap-3 rounded-[10px] border border-border p-3">
      <div className="flex-1"><p className="text-sm font-medium text-ink">{m.title}</p><p className="text-xs text-muted">{m.kind} · {Math.max(1,Math.round(m.sizeBytes/1024))} KB</p></div>
      <button className={btn} onClick={()=>onPick(m.title)}>Insert</button></div>)}</div></div>;
}
