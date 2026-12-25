"use client";
import {Pencil,Trash2} from "lucide-react";
import type {Annotation} from "../types/notebook.types";
import {chip,hlClass} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
import {usePDFNavigation} from "../hooks/usePDFNavigation";
import {AnnotationMarker} from "./AnnotationMarker";
import {AnnotationReattachment} from "./AnnotationReattachment";
export function AnnotationCard({a}:{a:Annotation}){
 const nb=useNotebookStore();const{go}=usePDFNavigation();
 return <article className="rounded-xl border border-border bg-surface p-3">
  <div className="flex items-center justify-between text-xs text-muted"><span><AnnotationMarker code={a.code} color={a.color} onClick={()=>go(a.page)}/>Page {a.page} · {a.section}</span><span>{a.created}</span></div>
  <button onClick={()=>go(a.page)} className="mt-2 block text-left"><mark className={`rounded px-0.5 text-sm ${hlClass[a.color]}`}>{a.quote}</mark></button>
  <p className="mt-2 text-sm text-ink">{a.comment}</p>
  <div className="mt-2 flex flex-wrap items-center gap-1.5">{a.tags.map(t=><span key={t} className={chip}>{t}</span>)}
   <span className="ml-auto flex gap-1">
    <button aria-label="Edit annotation" className="rounded p-1 text-muted hover:text-primary" onClick={()=>nb.set({editingAnnotationId:a.id,dialog:"edit-annotation"})}><Pencil size={14}/></button>
    <button aria-label="Delete annotation" className="rounded p-1 text-muted hover:text-error" onClick={()=>nb.set({editingAnnotationId:a.id,dialog:"delete-annotation"})}><Trash2 size={14}/></button></span></div>
  <AnnotationReattachment quote={a.quote} page={a.page}/></article>}
