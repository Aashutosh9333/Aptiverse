"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn } from "../components/LessonEditorLayout";
export default function ResourcePicker(){
  const s=useLessonEditorStore();
  const available=s.resourceCatalog.filter(r=>!s.attachedResources.some(a=>a.id===r.id));
  if(!available.length) return <p className="text-sm text-muted">All catalog resources are attached.</p>;
  return <div className="space-y-2">{available.map(r=><div key={r.id} className="flex items-center gap-3 rounded-[10px] border border-border p-3">
    <div className="flex-1"><p className="font-medium text-ink">{r.title}</p><p className="text-xs text-muted">{r.kind}</p></div>
    <button className={btn} onClick={()=>s.attachResource(r)}>Attach</button>
  </div>)}</div>;
}
