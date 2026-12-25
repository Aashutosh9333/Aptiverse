"use client";
import type {DocPage} from "../types/notebook.types";
import {paper} from "../data/notebook.mock";
import {PDFTextLayer} from "./PDFTextLayer";import {PDFAnnotationLayer} from "./PDFAnnotationLayer";
export function PDFPage({doc,zoom}:{doc:DocPage;zoom:number}){
 return <article className="relative mx-auto w-full max-w-3xl rounded-xl border border-border bg-surface p-8 shadow-sm max-sm:p-5"
  style={{fontSize:`${zoom}%`}} aria-label={`Sample page ${doc.page}`}>
  <div className="mb-6 flex justify-between border-b border-border pb-3 text-xs text-muted">
   <span>{paper.title} — Vaswani et al.</span><span>{doc.page}</span></div>
  <PDFAnnotationLayer page={doc.page}/><PDFTextLayer doc={doc}/>
  <p className="mt-8 border-t border-border pt-3 text-xs text-muted">Sample text layer for demonstration — not a real PDF rendering. Short paraphrase/excerpts only; open the original source for the full paper.</p>
 </article>}
