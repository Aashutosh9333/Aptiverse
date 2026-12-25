"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { getActiveEditor } from "../editor/activeEditor";
import SlashCommandMenu from "../editor/SlashCommandMenu";
import { btn,btnSoft } from "./LessonEditorLayout";
export default function EditorToolbar(){
  const s=useLessonEditorStore(); const [insertOpen,setInsertOpen]=useState(false);
  const cmd=(fn:(e:NonNullable<ReturnType<typeof getActiveEditor>>)=>void)=>{const e=getActiveEditor();if(e)fn(e);else s.notify("Click into a paragraph first, then use formatting.");};
  const tools:[string,string,()=>void][]=[
    ["B","Bold",()=>cmd(e=>e.chain().focus().toggleBold().run())],
    ["I","Italic",()=>cmd(e=>e.chain().focus().toggleItalic().run())],
    ["U","Underline",()=>cmd(e=>e.chain().focus().toggleUnderline().run())],
    ["<>","Inline code",()=>cmd(e=>e.chain().focus().toggleCode().run())],
    ["☰","Bullet list",()=>cmd(e=>e.chain().focus().toggleBulletList().run())],
    ["1.","Ordered list",()=>cmd(e=>e.chain().focus().toggleOrderedList().run())],
    ["❝","Quote",()=>cmd(e=>e.chain().focus().toggleBlockquote().run())],
    ["🔗","Link",()=>cmd(e=>{const url=window.prompt("Link URL","https://");if(url)e.chain().focus().setLink({href:url}).run();})],
  ];
  const selected=s.doc.blocks.find(b=>b.id===s.selectedBlockId);
  return <div className="relative flex flex-wrap items-center gap-1 border-b border-border py-2">
    <select aria-label="Block style" className="rounded-[10px] border border-border bg-surface px-2 py-1.5 text-sm text-ink" value={selected?.type==="heading"?"heading":"paragraph"}
      onChange={e=>{if(selected)s.updateBlock(selected.id,{type:e.target.value as "heading"|"paragraph",title:selected.title??selected.text,text:selected.text??selected.title});}}>
      <option value="paragraph">Paragraph</option><option value="heading">Heading</option>
    </select>
    {tools.map(([icon,label,fn])=><button key={label} title={label} aria-label={label} className="rounded-[10px] px-2.5 py-1.5 text-sm font-semibold text-ink hover:bg-surface-subtle" onClick={fn}>{icon}</button>)}
    <button className={btn} onClick={()=>s.insertBlock("table",s.selectedBlockId??undefined)}>▦ Table</button>
    <button className={btn} onClick={()=>s.insertBlock("code",s.selectedBlockId??undefined)}>{"{ }"} Code</button>
    <span className="mx-1 h-5 w-px bg-border"/>
    <button className={btn} aria-expanded={insertOpen} onClick={()=>setInsertOpen(!insertOpen)}>⊞ Insert</button>
    <button className={btnSoft+" ml-auto"} onClick={()=>s.set({inspectorTab:"ai",focusMode:false})}>✦ AI Write</button>
    {insertOpen&&<div className="absolute left-0 top-full z-30 mt-1"><SlashCommandMenu afterId={s.selectedBlockId??undefined} onClose={()=>setInsertOpen(false)}/></div>}
  </div>;
}
