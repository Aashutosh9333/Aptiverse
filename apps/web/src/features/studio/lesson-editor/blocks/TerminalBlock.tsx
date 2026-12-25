"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export default function TerminalBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const update=useLessonEditorStore(s=>s.updateBlock);
  return <div className="rounded-[10px] bg-code-surface p-4">
    <p className="mb-1 text-xs text-white/60">{block.title??"Terminal"}</p>
    {readOnly?<pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-white">{block.code}</pre>:
    <textarea aria-label="Terminal content" value={block.code??""} onChange={e=>update(block.id,{code:e.target.value})} rows={3} className="w-full bg-transparent font-mono text-[13px] leading-6 text-white outline-none"/>}
  </div>;
}
