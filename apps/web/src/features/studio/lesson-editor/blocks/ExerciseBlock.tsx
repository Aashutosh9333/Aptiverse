"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn,btnPrimary } from "../components/LessonEditorLayout";
export default function ExerciseBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const s=useLessonEditorStore();
  return <div className="rounded-2xl border border-success/40 bg-success-soft/50 p-4">
    <strong className="text-ink">⌨ {block.title??"Coding Exercise"}</strong>
    <p className="mt-1 text-[15px] text-ink">{block.text}</p>
    <pre className="mt-2 overflow-x-auto rounded-[10px] bg-code-surface p-3 font-mono text-[13px] text-white">{block.code}</pre>
    {!readOnly&&<div className="mt-3 flex gap-2">
      <button className={btnPrimary} onClick={()=>s.set({selectedBlockId:block.id,drawer:"exercise"})}>Open Exercise Builder</button>
      <button className={btn} onClick={()=>s.set({tab:"exercises"})}>All exercises</button></div>}
  </div>;
}
