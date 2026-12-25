"use client";
import { useLessonVersions } from "../hooks/useLessonVersions";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import LessonVersionCard from "./LessonVersionCard";
import LessonVersionComparison from "./LessonVersionComparison";
import { btn } from "../components/LessonEditorLayout";
export default function LessonVersionHistory(){
  const {versions}=useLessonVersions(); const s=useLessonEditorStore();
  const comparing=versions.find(v=>v.id===s.compareVersionId);
  return <div className="space-y-4">
    <p className="text-sm text-muted">Published versions are immutable. Restoring copies a version into the draft — learners keep seeing the published lesson.</p>
    {versions.map(v=><LessonVersionCard key={v.id} version={v} onCompare={()=>s.set({compareVersionId:v.id})}/>)}
    {comparing&&<><LessonVersionComparison version={comparing}/>
      <button className={btn} onClick={()=>s.set({compareVersionId:null})}>Close comparison</button></>}
  </div>;
}
