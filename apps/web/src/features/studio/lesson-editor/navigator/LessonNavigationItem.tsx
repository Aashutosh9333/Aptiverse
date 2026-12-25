"use client";
import type { NavigatorLesson } from "../types/lesson.types";
export default function LessonNavigationItem({lesson,selected,onSelect}:{lesson:NavigatorLesson;selected:boolean;onSelect:()=>void}){
  return <button onClick={onSelect} aria-current={selected?"page":undefined} className={`block w-full rounded-[10px] px-3 py-2 text-left ${selected?"bg-pill":"hover:bg-surface-subtle"}`}>
    <span className={`block text-sm font-medium ${selected?"text-primary-strong":"text-ink"}`}>{lesson.title}</span>
    <span className="block text-xs text-muted">{selected?"● ":""}{lesson.status}</span></button>;
}
