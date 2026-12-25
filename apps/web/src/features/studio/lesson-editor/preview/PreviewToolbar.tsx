"use client";
import { useLessonPreview } from "../hooks/useLessonPreview";
import PreviewViewportSelector from "./PreviewViewportSelector";
export default function PreviewToolbar(){
  const p=useLessonPreview();
  return <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
    <span className="text-sm font-medium text-ink">Learner preview (shared P05 renderer style)</span>
    <PreviewViewportSelector value={p.viewport} onChange={p.setViewport}/></div>;
}
