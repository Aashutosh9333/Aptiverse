"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { BLOCK_LABELS, type BlockType } from "../types/contentBlock.types";
const ORDER:BlockType[]=["paragraph","heading","code","callout","table","image","video","diagram","terminal","file-tree","quiz","exercise","resource","summary"];
export default function SlashCommandMenu({afterId,onClose}:{afterId?:string;onClose:()=>void}){
  const insertBlock=useLessonEditorStore(s=>s.insertBlock);
  return <div className="w-72 rounded-2xl border border-border bg-surface p-2 shadow-lg" role="menu" aria-label="Insert content block">
    <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted">Insert block</p>
    <div className="grid grid-cols-2 gap-1">{ORDER.map(t=>
      <button key={t} role="menuitem" className="rounded-[10px] px-2.5 py-2 text-left text-sm text-ink hover:bg-pill" onClick={()=>{insertBlock(t,afterId);onClose();}}>{BLOCK_LABELS[t]}</button>)}
    </div>
  </div>;
}
