"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export default function FocusMode(){
  const s=useLessonEditorStore();
  return <button className={`rounded-[10px] px-2.5 py-1.5 text-sm font-medium ${s.focusMode?"bg-pill text-primary-strong":"text-muted hover:bg-surface-subtle"}`} aria-pressed={s.focusMode} onClick={()=>s.set({focusMode:!s.focusMode})}>⛶ Focus Mode</button>;
}
