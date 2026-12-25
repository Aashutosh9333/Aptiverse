"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import type { EditorTab } from "../types/editor.types";
import FocusMode from "./FocusMode";
import { btn } from "./LessonEditorLayout";
import { convertToMarkdown } from "../utils/convertToMarkdown";
const TABS:{id:EditorTab;label:string}[]=[{id:"content",label:"Content"},{id:"markdown",label:"Markdown"},{id:"exercises",label:"Exercises"},{id:"resources",label:"Resources"},{id:"preview",label:"Preview"}];
export default function LessonEditorTabs(){
  const s=useLessonEditorStore(); const [menu,setMenu]=useState(false);
  const exportMd=()=>{const blob=new Blob([convertToMarkdown(s.doc.meta.title,s.doc.blocks)],{type:"text/markdown"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=s.doc.meta.slug+".md";a.click();URL.revokeObjectURL(a.href);s.notify("Markdown exported.");};
  return <div className="relative flex flex-wrap items-center gap-1 border-b border-border">
    {TABS.map(t=><button key={t.id} onClick={()=>s.set({tab:t.id})} aria-current={s.tab===t.id?"page":undefined} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${s.tab===t.id?"border-primary text-primary-strong":"border-transparent text-muted hover:text-ink"}`}>{t.label}</button>)}
    <div className="ml-auto flex items-center gap-1">
      <button className={btn} disabled={!s.past.length} onClick={s.undo} aria-label="Undo">↶</button>
      <button className={btn} disabled={!s.future.length} onClick={s.redo} aria-label="Redo">↷</button>
      <FocusMode/>
      <button className={btn} aria-label="More actions" aria-expanded={menu} onClick={()=>setMenu(!menu)}>•••</button>
    </div>
    {menu&&<div className="absolute right-0 top-full z-30 mt-1 w-64 rounded-2xl border border-border bg-surface p-2 shadow-lg">
      {([["Insert media…",()=>s.set({dialog:"media"})],["Mermaid diagram…",()=>s.set({dialog:"mermaid"})],["AI lesson generator…",()=>s.set({dialog:"ai-generator"})],["Publish lesson…",()=>s.set({dialog:"publish"})],["Export Markdown",exportMd],["Simulate editing conflict (demo)",()=>s.set({dialog:"conflict"})]] as [string,()=>void][]).map(([label,fn])=>
        <button key={label} className="block w-full rounded-[10px] px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle" onClick={()=>{setMenu(false);fn();}}>{label}</button>)}
    </div>}
  </div>;
}
