"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn } from "../components/LessonEditorLayout";
export default function SummaryBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const update=useLessonEditorStore(s=>s.updateBlock); const items=block.items??[];
  return <div className="rounded-2xl border border-border bg-surface-subtle/60 p-4">
    <strong className="text-ink">{block.title??"Summary"}</strong>
    <ul className="mt-2 space-y-1.5">{items.map((item,i)=><li key={i} className="flex items-start gap-2 text-[15px] text-ink"><span className="text-success">✓</span>
      {readOnly?<span>{item}</span>:<input aria-label={`Takeaway ${i+1}`} value={item} onChange={e=>update(block.id,{items:items.map((x,j)=>j===i?e.target.value:x)})} className="w-full bg-transparent outline-none focus:bg-surface"/>}
    </li>)}</ul>
    {!readOnly&&<button className={btn+" mt-2"} onClick={()=>update(block.id,{items:[...items,"New takeaway"]})}>+ Add takeaway</button>}
  </div>;
}
