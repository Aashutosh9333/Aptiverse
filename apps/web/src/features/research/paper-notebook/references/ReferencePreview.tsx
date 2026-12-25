"use client";import type {Reference} from "../types/notebook.types";
export function ReferencePreview({r}:{r:Reference}){
 return <p className="mt-1 text-xs text-muted">{r.authors} · {r.venue} · {r.year}. Cited by this paper (sample metadata).</p>}
