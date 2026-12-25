"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export default function HeadingBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const update=useLessonEditorStore(s=>s.updateBlock);
  if(readOnly) return <h2 className="mt-4 font-display text-2xl font-bold text-ink">{block.title}</h2>;
  return <input aria-label="Heading text" value={block.title??""} onChange={e=>update(block.id,{title:e.target.value})} className="mt-2 w-full bg-transparent font-display text-2xl font-bold text-ink outline-none focus:bg-surface-subtle"/>;
}
