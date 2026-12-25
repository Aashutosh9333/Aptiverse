"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
const TONES={info:"border-primary/40 bg-pill/50",tip:"border-success/40 bg-success-soft",warning:"border-warning/50 bg-warning-soft",mistake:"border-error/40 bg-error-soft"} as const;
export default function CalloutBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const update=useLessonEditorStore(s=>s.updateBlock); const tone=TONES[block.variant??"info"];
  return <div className={`rounded-2xl border p-4 ${tone}`}>
    <div className="flex items-center gap-2"><span aria-hidden>💡</span>
      {readOnly?<strong className="text-primary-strong">{block.title}</strong>:
      <><input aria-label="Callout title" value={block.title??""} onChange={e=>update(block.id,{title:e.target.value})} className="bg-transparent font-semibold text-primary-strong outline-none"/>
      <select aria-label="Callout variant" value={block.variant??"info"} onChange={e=>update(block.id,{variant:e.target.value as ContentBlock["variant"]})} className="ml-auto rounded-[8px] border border-border bg-surface px-2 py-1 text-xs text-ink">
        {["info","tip","warning","mistake"].map(v=><option key={v} value={v}>{v}</option>)}</select></>}
    </div>
    {readOnly?<p className="mt-1 text-[15px] leading-7 text-ink">{block.text}</p>:
    <textarea aria-label="Callout text" value={block.text??""} onChange={e=>update(block.id,{text:e.target.value})} className="mt-1 w-full bg-transparent text-[15px] leading-7 text-ink outline-none" rows={2}/>}
  </div>;
}
