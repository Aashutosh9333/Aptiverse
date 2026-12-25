"use client";import type {ResearchNote} from "../types/notebook.types";
export function NoteVersionHistory({note}:{note:ResearchNote}){
 return <div className="rounded-xl border border-border bg-surface p-4">
  <h4 className="mb-2 font-display font-bold text-ink">Version history</h4>
  <ul className="space-y-2">{note.versions.map((v,i)=><li key={i} className="border-l-2 border-pill pl-3 text-sm">
   <span className="font-medium text-ink">{v.at}</span><p className="text-muted">{v.body}</p></li>)}</ul></div>}
