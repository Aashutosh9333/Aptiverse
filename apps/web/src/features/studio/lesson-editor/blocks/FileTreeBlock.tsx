"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export default function FileTreeBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const update=useLessonEditorStore(s=>s.updateBlock);
  return <div className="rounded-[10px] border border-border bg-surface-subtle/60 p-4">
    <p className="mb-1 font-semibold text-ink">{block.title??"Project structure"}</p>
    {readOnly?<pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-ink">{block.code}</pre>:
    <textarea aria-label="File structure" value={block.code??""} onChange={e=>update(block.id,{code:e.target.value})} rows={4} className="w-full bg-transparent font-mono text-[13px] leading-6 text-ink outline-none"/>}
  </div>;
}
