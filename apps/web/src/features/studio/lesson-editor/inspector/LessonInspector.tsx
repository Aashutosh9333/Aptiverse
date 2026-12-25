"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import type { InspectorTab } from "../types/editor.types";
import LessonSettings from "./LessonSettings";
import LessonOutline from "./LessonOutline";
import LessonReviewPanel from "../reviews/LessonReviewPanel";
import AILessonAssistant from "../ai/AILessonAssistant";
const TABS:{id:InspectorTab;label:string}[]=[{id:"settings",label:"Settings"},{id:"outline",label:"Outline"},{id:"review",label:"Review"},{id:"ai",label:"✦ AI"}];
export default function LessonInspector(){
  const s=useLessonEditorStore();
  return <aside className="rounded-2xl border border-border bg-surface p-4" aria-label="Lesson inspector">
    <h2 className="font-display text-base font-bold text-ink">Lesson Inspector</h2>
    <div className="mt-2 flex gap-1 border-b border-border">{TABS.map(t=>
      <button key={t.id} onClick={()=>s.set({inspectorTab:t.id})} className={`border-b-2 px-2.5 py-2 text-sm font-medium ${s.inspectorTab===t.id?"border-primary text-primary-strong":"border-transparent text-muted hover:text-ink"}`}>{t.label}</button>)}</div>
    <div className="pt-4">
      {s.inspectorTab==="settings"&&<LessonSettings/>}
      {s.inspectorTab==="outline"&&<LessonOutline/>}
      {s.inspectorTab==="review"&&<LessonReviewPanel/>}
      {s.inspectorTab==="ai"&&<AILessonAssistant/>}
    </div>
  </aside>;
}
