"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { inputCls,labelCls } from "../components/LessonEditorLayout";
export default function ImageBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const s=useLessonEditorStore();
  return <figure>
    {block.url?<img src={block.url} alt={block.caption??block.title??""} className="max-h-80 w-full rounded-[10px] border border-border object-contain bg-surface-subtle"/>:
    <div className="flex h-40 items-center justify-center rounded-[10px] border border-dashed border-border bg-surface-subtle text-sm text-muted">No image yet — add a URL or use Insert Media</div>}
    {readOnly?<figcaption className="mt-1 text-center text-sm text-muted">{block.caption}</figcaption>:
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <div><label className={labelCls}>Image URL</label><input className={inputCls} value={block.url??""} onChange={e=>s.updateBlock(block.id,{url:e.target.value})} placeholder="https://…"/></div>
      <div><label className={labelCls}>Caption / alt text</label><input className={inputCls} value={block.caption??""} onChange={e=>s.updateBlock(block.id,{caption:e.target.value})}/></div>
      <button className="text-left text-sm font-medium text-primary-strong hover:underline" onClick={()=>s.set({dialog:"media"})}>Open media library…</button>
    </div>}
  </figure>;
}
