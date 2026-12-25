"use client";import {ChevronLeft,ChevronRight} from "lucide-react";
import {usePDFNavigation} from "../hooks/usePDFNavigation";import {paper} from "../data/notebook.mock";
export function PageNavigation(){const{page,go,next,prev}=usePDFNavigation();
 return <div className="flex items-center gap-1">
  <button aria-label="Previous page" onClick={prev} className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><ChevronLeft size={16}/></button>
  <label className="text-xs text-muted">Page <input aria-label="Page number" type="number" min={1} max={paper.totalPages} value={page}
   onChange={e=>go(Number(e.target.value)||1)} className="w-12 rounded border border-border bg-surface px-1 py-0.5 text-center text-sm text-ink"/> / {paper.totalPages}</label>
  <button aria-label="Next page" onClick={next} className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><ChevronRight size={16}/></button></div>}
