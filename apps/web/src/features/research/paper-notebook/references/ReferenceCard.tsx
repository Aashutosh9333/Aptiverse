"use client";import type {Reference} from "../types/notebook.types";
import {ReferencePreview} from "./ReferencePreview";import {SaveReferenceButton} from "./SaveReferenceButton";
export function ReferenceCard({r}:{r:Reference}){
 return <article className="rounded-xl border border-border bg-surface p-3">
  <h4 className="text-sm font-semibold text-ink">{r.title}</h4><ReferencePreview r={r}/>
  <div className="mt-2"><SaveReferenceButton id={r.id} saved={r.saved}/></div></article>}
