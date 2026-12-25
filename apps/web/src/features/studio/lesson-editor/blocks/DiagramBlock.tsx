"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import MermaidPreview from "../diagrams/MermaidPreview";
import { btn } from "../components/LessonEditorLayout";
export default function DiagramBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const s=useLessonEditorStore();
  return <div className="rounded-2xl border border-border bg-surface-subtle/50 p-4">
    <div className="mb-2 flex items-center justify-between"><strong className="text-ink">{block.title??"Diagram"}</strong>
    {!readOnly&&<button className={btn} onClick={()=>s.set({selectedBlockId:block.id,dialog:"mermaid"})}>Edit diagram</button>}</div>
    <MermaidPreview source={block.source??""}/>
  </div>;
}
