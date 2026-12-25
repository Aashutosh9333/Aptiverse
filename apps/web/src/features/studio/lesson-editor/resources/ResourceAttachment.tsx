"use client";
import type { LessonResource } from "../types/lesson.types";
export default function ResourceAttachment({resource,onRemove}:{resource:LessonResource;onRemove?:()=>void}){
  return <div className="flex items-center gap-3 rounded-[10px] border border-border p-3">
    <span aria-hidden>🔗</span>
    <div className="min-w-0 flex-1"><a href={resource.url} target="_blank" rel="noreferrer" className="font-medium text-primary-strong hover:underline">{resource.title}</a>
    <p className="text-xs text-muted">{resource.kind}</p></div>
    {onRemove&&<button className="text-sm text-muted hover:text-error" onClick={onRemove}>Remove</button>}
  </div>;
}
