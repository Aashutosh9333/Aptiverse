"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import LessonQualityChecks from "./LessonQualityChecks";
import LessonImpactPreview from "./LessonImpactPreview";
import { btn,btnPrimary } from "../components/LessonEditorLayout";
export default function LessonPublishingPanel(){
  const s=useLessonEditorStore();
  return <div className="space-y-4"><LessonQualityChecks/><LessonImpactPreview/>
    <p className="text-sm text-muted">Publishing is transactional and creates an immutable version learners will see. Approval by a reviewer is required first.</p>
    <div className="flex gap-2">
      <button className={btnPrimary} onClick={()=>s.publishLesson()}>Publish {s.doc.meta.version}</button>
      <button className={btn} onClick={()=>s.set({dialog:null})}>Cancel</button></div>
  </div>;
}
