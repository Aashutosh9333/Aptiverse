"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import ResourceAttachment from "./ResourceAttachment";
import ResourcePicker from "./ResourcePicker";
export default function LessonResources(){
  const s=useLessonEditorStore();
  return <div className="space-y-6 p-4">
    <div><h2 className="font-display text-lg font-bold text-ink">Attached resources</h2>
      <div className="mt-3 space-y-2">{s.attachedResources.map(r=>
        <ResourceAttachment key={r.id} resource={r} onRemove={()=>s.set({attachedResources:s.attachedResources.filter(x=>x.id!==r.id)})}/>)}
        {!s.attachedResources.length&&<p className="text-sm text-muted">No resources attached yet.</p>}</div></div>
    <div><h2 className="font-display text-lg font-bold text-ink">Add from library</h2><div className="mt-3"><ResourcePicker/></div></div>
  </div>;
}
