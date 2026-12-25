"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { BLOCK_LABELS, type ContentBlock } from "../types/contentBlock.types";
export default function BlockToolbar({block,index,total}:{block:ContentBlock;index:number;total:number}){
  const s=useLessonEditorStore();
  const b="rounded-[8px] px-2 py-1 text-xs font-medium text-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-40";
  return <div className="flex flex-wrap items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
    <span className="mr-1 rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted">{BLOCK_LABELS[block.type]}</span>
    <button className={b} disabled={index===0} aria-label="Move block up" onClick={()=>s.moveBlock(block.id,-1)}>↑</button>
    <button className={b} disabled={index===total-1} aria-label="Move block down" onClick={()=>s.moveBlock(block.id,1)}>↓</button>
    <button className={b} onClick={()=>s.duplicateBlock(block.id)}>Duplicate</button>
    <button className={b} onClick={()=>s.set({selectedBlockId:block.id,inspectorTab:"review",focusMode:false})}>Comment</button>
    <button className={b+" hover:text-error"} onClick={()=>s.set({pendingDeleteId:block.id,dialog:"delete-block"})}>Delete</button>
  </div>;
}
