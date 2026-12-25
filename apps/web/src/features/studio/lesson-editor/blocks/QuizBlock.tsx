"use client";
import { useState } from "react";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn } from "../components/LessonEditorLayout";
export default function QuizBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const s=useLessonEditorStore(); const [picked,setPicked]=useState<number|null>(null);
  return <div className="rounded-2xl border border-accent-purple/40 bg-pill/40 p-4">
    <div className="flex items-center justify-between"><strong className="text-ink">❓ {block.title??"Knowledge Check"}</strong>
    {!readOnly&&<button className={btn} onClick={()=>s.set({tab:"exercises"})}>Edit quiz</button>}</div>
    <p className="mt-1 text-[15px] text-ink">{block.text}</p>
    <div className="mt-2 space-y-1.5">{(block.options??[]).map((o,i)=>
      <button key={i} onClick={()=>setPicked(i)} className={`block w-full rounded-[10px] border px-3 py-2 text-left text-sm ${picked===i?(i===block.answer?"border-success bg-success-soft text-success-strong":"border-error bg-error-soft text-error-strong"):"border-border bg-surface text-ink hover:bg-surface-subtle"}`}>{o}</button>)}</div>
    {picked!==null&&<p className="mt-2 text-sm text-muted">{picked===block.answer?"Correct. ":"Not quite. "}{block.explanation}</p>}
  </div>;
}
