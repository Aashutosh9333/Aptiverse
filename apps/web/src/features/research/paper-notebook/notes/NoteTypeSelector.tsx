"use client";import type {NoteType} from "../types/notebook.types";
const types:NoteType[]=["Technical Explanation","Paper Summary","Implementation Idea","Question","Critique"];
export function NoteTypeSelector({value,onChange}:{value:NoteType;onChange:(t:NoteType)=>void}){
 return <select aria-label="Note type" value={value} onChange={e=>onChange(e.target.value as NoteType)}
  className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm text-ink">
  {types.map(t=><option key={t}>{t}</option>)}</select>}
