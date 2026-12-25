"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { inputCls,labelCls } from "../components/LessonEditorLayout";
export default function VideoBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const update=useLessonEditorStore(s=>s.updateBlock);
  return <div>
    {block.url?<video controls src={block.url} className="w-full rounded-[10px] border border-border"/>:
    <div className="flex h-40 items-center justify-center rounded-[10px] border border-dashed border-border bg-surface-subtle text-sm text-muted">▶ Video (add a URL to embed)</div>}
    {readOnly?<p className="mt-1 text-sm text-muted">{block.caption}</p>:
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <div><label className={labelCls}>Video URL</label><input className={inputCls} value={block.url??""} onChange={e=>update(block.id,{url:e.target.value})} placeholder="https://…/video.mp4"/></div>
      <div><label className={labelCls}>Caption</label><input className={inputCls} value={block.caption??""} onChange={e=>update(block.id,{caption:e.target.value})}/></div>
    </div>}
  </div>;
}
