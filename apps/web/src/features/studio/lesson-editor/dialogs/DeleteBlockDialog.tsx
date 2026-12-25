"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { DialogShell,btn } from "../components/LessonEditorLayout";
import { BLOCK_LABELS } from "../types/contentBlock.types";
export default function DeleteBlockDialog(){
  const s=useLessonEditorStore(); const block=s.doc.blocks.find(b=>b.id===s.pendingDeleteId);
  return <DialogShell title="Delete this block?" onClose={()=>s.set({dialog:null,pendingDeleteId:null})}>
    <p className="text-sm text-muted">The {block?BLOCK_LABELS[block.type]:""} block{block?.title?` “${block.title}”`:""} will be removed from the draft. Undo can restore it.</p>
    <div className="mt-4 flex gap-2">
      <button className="rounded-[10px] bg-error-filled px-3 py-2 text-sm font-semibold text-white" onClick={()=>block&&s.deleteBlock(block.id)}>Delete Block</button>
      <button className={btn} onClick={()=>s.set({dialog:null,pendingDeleteId:null})}>Cancel</button></div>
  </DialogShell>;
}
