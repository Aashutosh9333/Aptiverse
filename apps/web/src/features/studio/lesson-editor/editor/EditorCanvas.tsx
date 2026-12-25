"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { calculateReadingTime } from "../utils/calculateReadingTime";
import ContentBlockRenderer from "./ContentBlockRenderer";
import BlockToolbar from "./BlockToolbar";
import SlashCommandMenu from "./SlashCommandMenu";
import { btn,chip } from "../components/LessonEditorLayout";
export default function EditorCanvas(){
  const s=useLessonEditorStore(); const [insertAfter,setInsertAfter]=useState<string|null>(null);
  const exercises=s.doc.blocks.filter(b=>b.type==="exercise").length;
  const quizzes=s.doc.blocks.filter(b=>b.type==="quiz").length;
  return <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8">
    <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{s.doc.meta.title}</h1>
    <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
      <span className={chip}>{s.doc.meta.track}</span><span>· {s.doc.meta.difficulty}</span>
      <span>· {calculateReadingTime(s.doc.blocks)} min read</span><span>· {exercises} coding exercises</span><span>· {quizzes} quiz</span>
    </p>
    <div className="mt-6 space-y-5">
      {s.doc.blocks.map((block,i)=><div key={block.id} id={"block-"+block.id} className={`group rounded-2xl p-2 ${s.selectedBlockId===block.id?"ring-1 ring-primary/40":""}`}
        onClick={()=>s.set({selectedBlockId:block.id})}>
        <BlockToolbar block={block} index={i} total={s.doc.blocks.length}/>
        <ContentBlockRenderer block={block}/>
        <div className="relative mt-1">
          <button className="text-xs font-medium text-muted opacity-0 hover:text-primary-strong group-hover:opacity-100" onClick={()=>setInsertAfter(insertAfter===block.id?null:block.id)}>+ Insert block below</button>
          {insertAfter===block.id&&<div className="absolute left-0 top-full z-30 mt-1"><SlashCommandMenu afterId={block.id} onClose={()=>setInsertAfter(null)}/></div>}
        </div>
      </div>)}
    </div>
    <button className={btn+" mt-6 w-full justify-center border-dashed"} onClick={()=>s.insertBlock("paragraph")}>+ Add paragraph block</button>
  </div>;
}
