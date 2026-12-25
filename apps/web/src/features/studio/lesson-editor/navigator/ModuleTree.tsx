"use client";
import type { NavigatorModule } from "../types/lesson.types";
import LessonNavigationItem from "./LessonNavigationItem";
export default function ModuleTree({mod,open,selectedId,onToggle,onSelect}:{mod:NavigatorModule;open:boolean;selectedId:string;onToggle:()=>void;onSelect:(id:string,title:string)=>void}){
  return <div>
    <button className="flex w-full items-center justify-between rounded-[10px] px-2 py-2 text-left text-sm font-medium text-ink hover:bg-surface-subtle" aria-expanded={open} onClick={onToggle}>
      <span>{open?"⌄":"›"} {mod.title}</span><span className="text-xs text-muted">{mod.lessons.length}</span></button>
    {open&&<div className="ml-2 space-y-0.5">{mod.lessons.map(l=><LessonNavigationItem key={l.id} lesson={l} selected={l.id===selectedId} onSelect={()=>onSelect(l.id,l.title)}/>)}</div>}
  </div>;
}
