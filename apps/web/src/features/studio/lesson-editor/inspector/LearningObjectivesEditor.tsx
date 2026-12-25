"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn,inputCls } from "../components/LessonEditorLayout";
export default function LearningObjectivesEditor(){
  const s=useLessonEditorStore(); const [draft,setDraft]=useState("");
  const setObjectives=(objectives:string[])=>s.set({doc:{...s.doc,objectives},dirty:true,saveState:"dirty"});
  return <div>
    <div className="flex items-center justify-between"><h3 className="font-semibold text-ink">Learning Objectives</h3></div>
    <ul className="mt-2 space-y-2">{s.doc.objectives.map((o,i)=><li key={i} className="flex items-start gap-2 text-sm text-ink">
      <span className="text-primary">◎</span><span className="flex-1">{o}</span>
      <button aria-label={`Remove objective ${i+1}`} className="text-muted hover:text-error" onClick={()=>setObjectives(s.doc.objectives.filter((_,j)=>j!==i))}>✕</button></li>)}</ul>
    <div className="mt-3 flex gap-2"><input aria-label="New objective" className={inputCls} placeholder="Add objective…" value={draft} onChange={e=>setDraft(e.target.value)}/>
      <button className={btn} disabled={!draft.trim()} onClick={()=>{setObjectives([...s.doc.objectives,draft.trim()]);setDraft("");}}>+ Add</button></div>
  </div>;
}
