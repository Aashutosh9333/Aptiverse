"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { generateLessonOutline } from "../utils/generateLessonOutline";
export default function LessonOutline(){
  const s=useLessonEditorStore(); const outline=generateLessonOutline(s.doc.blocks);
  if(!outline.length) return <p className="text-sm text-muted">No headings yet. Add a heading block to build the outline.</p>;
  return <ol className="space-y-1">{outline.map((o,i)=><li key={o.id}>
    <button className="w-full rounded-[10px] px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle"
      onClick={()=>{s.set({tab:"content",selectedBlockId:o.id});document.getElementById("block-"+o.id)?.scrollIntoView({behavior:"smooth",block:"center"});}}>
      <span className="mr-2 text-muted">{String(i+1).padStart(2,"0")}</span>{o.title}</button></li>)}</ol>;
}
