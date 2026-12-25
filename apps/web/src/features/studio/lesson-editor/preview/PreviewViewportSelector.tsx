"use client";
import type { PreviewViewport } from "../types/editor.types";
export default function PreviewViewportSelector({value,onChange}:{value:PreviewViewport;onChange:(v:PreviewViewport)=>void}){
  return <div className="flex gap-1">{(["desktop","tablet","mobile"] as PreviewViewport[]).map(v=>
    <button key={v} aria-pressed={value===v} onClick={()=>onChange(v)} className={`rounded-[10px] px-3 py-1.5 text-sm font-medium capitalize ${value===v?"bg-pill text-primary-strong":"text-muted hover:bg-surface-subtle"}`}>{v}</button>)}</div>;
}
