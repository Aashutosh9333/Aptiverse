"use client";
import {Copy,Quote,Sparkles,StickyNote} from "lucide-react";
import {useState} from "react";
import {useSelectionStore} from "../store/annotation-selection.store";
import {useNotebookStore} from "../store/notebook-ui.store";
import {AnnotationColorPicker} from "./AnnotationColorPicker";
import type {HighlightColor} from "../types/notebook.types";
export function TextSelectionToolbar(){
 const{selectedText,set}=useSelectionStore();const nb=useNotebookStore();const[color,setColor]=useState<HighlightColor>("yellow");
 if(!selectedText)return null;
 return <div className="sticky bottom-4 z-20 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 shadow-lg" role="toolbar" aria-label="Text selection">
  <AnnotationColorPicker value={color} onChange={setColor}/>
  <button className="inline-flex items-center gap-1 text-sm font-medium text-ink hover:text-primary" onClick={()=>set({popover:true})}><StickyNote size={15}/>Add Note</button>
  <button className="inline-flex items-center gap-1 text-sm font-medium text-primary" onClick={()=>nb.set({rightTab:"ai"})}><Sparkles size={15}/>Ask AI</button>
  <button className="inline-flex items-center gap-1 text-sm text-ink hover:text-primary" onClick={()=>{navigator.clipboard?.writeText(selectedText);nb.notify("Selection copied")}}><Copy size={15}/>Copy</button>
  <button className="inline-flex items-center gap-1 text-sm text-ink hover:text-primary" onClick={()=>nb.set({dialog:"cite"})}><Quote size={15}/>Cite</button>
  <button className="text-xs text-muted" onClick={()=>set({selectedText:""})}>Clear</button></div>}
