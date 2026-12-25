"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { convertToMarkdown } from "../utils/convertToMarkdown";
import { parseMarkdown } from "../utils/parseMarkdown";
import { btn,btnPrimary,inputCls } from "../components/LessonEditorLayout";
export default function MarkdownEditor(){
  const s=useLessonEditorStore();
  const [md,setMd]=useState(()=>convertToMarkdown(s.doc.meta.title,s.doc.blocks));
  const [error,setError]=useState("");
  const apply=()=>{const blocks=parseMarkdown(md);if(!blocks.length){setError("No content blocks could be parsed from this Markdown.");return;}setError("");s.replaceBlocks(blocks,`Markdown applied — ${blocks.length} blocks parsed into the canonical document.`);s.set({tab:"content"});};
  return <div className="p-4">
    <p className="mb-3 text-sm text-muted">Markdown is a view of the canonical block document. Edit, then apply to re-parse into blocks (headings, paragraphs, code fences, tables, lists, quotes and Mermaid are supported).</p>
    <textarea aria-label="Lesson Markdown" className={inputCls+" min-h-[480px] font-mono text-[13px] leading-6"} value={md} onChange={e=>setMd(e.target.value)}/>
    {error&&<p className="mt-2 text-sm text-error" role="alert">{error}</p>}
    <div className="mt-3 flex gap-2">
      <button className={btnPrimary} onClick={apply}>Apply Markdown to Blocks</button>
      <button className={btn} onClick={()=>setMd(convertToMarkdown(s.doc.meta.title,s.doc.blocks))}>Regenerate from Blocks</button>
      <span className="ml-auto text-sm text-muted">{md.split(/\s+/).filter(Boolean).length} words</span>
    </div>
  </div>;
}
