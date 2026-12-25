"use client";
import {Hand,Highlighter,MessageSquarePlus,RotateCw,Search,TextCursorInput,Underline} from "lucide-react";
import {usePdfStore} from "../store/pdf-viewer.store";
import {PageNavigation} from "./PageNavigation";import {ZoomControls} from "./ZoomControls";
export function PDFToolbar(){
 const{tool,searchOpen,set}=usePdfStore();
 const tools=[{id:"select",icon:TextCursorInput,label:"Select text"},{id:"hand",icon:Hand,label:"Pan"},{id:"highlight",icon:Highlighter,label:"Highlight"},{id:"underline",icon:Underline,label:"Underline"},{id:"comment",icon:MessageSquarePlus,label:"Comment"}];
 return <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-3 py-2" role="toolbar" aria-label="PDF toolbar">
  <PageNavigation/><span className="h-5 w-px bg-border"/><ZoomControls/><span className="h-5 w-px bg-border"/>
  {tools.map(t=><button key={t.id} aria-label={t.label} title={t.label} onClick={()=>set({tool:t.id})}
   className={`rounded-lg p-1.5 ${tool===t.id?"bg-pill text-primary-strong":"text-muted hover:bg-surface-subtle"}`}><t.icon size={16}/></button>)}
  <button aria-label="Search document" onClick={()=>set({searchOpen:!searchOpen})} className={`rounded-lg p-1.5 ${searchOpen?"bg-pill text-primary-strong":"text-muted hover:bg-surface-subtle"}`}><Search size={16}/></button>
  <button aria-label="Rotate (sample)" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><RotateCw size={16}/></button></div>}
