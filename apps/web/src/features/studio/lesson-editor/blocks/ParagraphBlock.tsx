"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import dynamic from "next/dynamic";
// Tiptap is heavy and only needed when editing — split it out.
const RichTextEditor = dynamic(() => import("../editor/RichTextEditor"), {
  ssr: false,
  loading: () => <p role="status" className="text-sm text-muted">Loading editor…</p>,
});
export default function ParagraphBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const s=useLessonEditorStore();
  if(readOnly) return <p className="text-[15px] leading-7 text-ink">{block.text}</p>;
  return <RichTextEditor key={block.id} initialText={block.text??""} onFocus={()=>s.set({selectedBlockId:block.id})} onChange={text=>s.updateBlock(block.id,{text})}/>;
}
