"use client";
import {Expand,MoreHorizontal,Plus} from "lucide-react";
import {useResearchNotebook} from "../hooks/useResearchNotebook";
import {btnPrimary} from "../components/notebook-ui";
import {ResearchNoteList} from "./ResearchNoteList";
import {QuickNoteEditor} from "./QuickNoteEditor";
import {AnnotationManager} from "../annotations/AnnotationManager";
import {PaperAssistant} from "../ai-assistant/PaperAssistant";
import {PaperReferences} from "../references/PaperReferences";
import {LinkedProjects} from "../projects/LinkedProjects";
export function ResearchNotebookPanel(){
 const nb=useResearchNotebook();
 const tabs=[{id:"notes",label:"Notes"},{id:"annotations",label:"Annotations"},{id:"ai",label:"AI Assistant"},{id:"references",label:"References"}] as const;
 return <aside className="flex w-96 shrink-0 flex-col border-l border-border bg-canvas max-xl:hidden" aria-label="Research Notebook">
  <div className="flex items-center justify-between px-4 pt-3">
   <h2 className="font-display text-lg font-bold text-ink">Research Notebook</h2>
   <button aria-label="Notebook options" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle" onClick={()=>nb.set({dialog:"more"})}><MoreHorizontal size={18}/></button></div>
  <div className="flex gap-4 border-b border-border px-4" role="tablist" aria-label="Notebook tabs">
   {tabs.map(t=><button key={t.id} role="tab" aria-selected={nb.rightTab===t.id} onClick={()=>nb.set({rightTab:t.id})}
    className={`border-b-2 py-2 text-sm font-medium ${nb.rightTab===t.id?"border-primary text-primary":"border-transparent text-muted hover:text-ink"}`}>{t.label}</button>)}</div>
  <div className="flex-1 space-y-4 overflow-y-auto p-4">
   {nb.rightTab==="notes"&&<>
    <div className="flex items-start justify-between gap-2">
     <div><p className="text-sm font-semibold text-ink">Your Research Notebook</p>
     <p className="text-xs text-muted">{nb.notes.length} notes · {nb.annotations.length} annotations · {nb.bookmarks.length} bookmarks</p></div>
     <div className="flex gap-1.5">
      <button className={btnPrimary} onClick={()=>nb.set({view:"note-editor"})}><Plus size={15}/>New Note</button>
      <button aria-label="Expand notebook" className="rounded-lg border border-border bg-surface p-1.5 text-muted" onClick={()=>nb.set({view:"summary"})}><Expand size={15}/></button></div></div>
    <ResearchNoteList/><QuickNoteEditor/><LinkedProjects/></>}
   {nb.rightTab==="annotations"&&<AnnotationManager/>}
   {nb.rightTab==="ai"&&<PaperAssistant/>}
   {nb.rightTab==="references"&&<PaperReferences/>}
  </div></aside>}
