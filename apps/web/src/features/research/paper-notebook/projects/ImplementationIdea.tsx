"use client";import type {LinkedProject} from "../types/notebook.types";
export function ImplementationIdea({p}:{p:LinkedProject}){
 return <div className="rounded-xl border border-border bg-surface p-3">
  <h4 className="text-sm font-semibold text-ink">{p.name}</h4><p className="text-sm text-muted">{p.idea}</p></div>}
