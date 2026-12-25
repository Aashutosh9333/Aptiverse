"use client";import {usePDFNavigation} from "../hooks/usePDFNavigation";
export function PDFPageThumbnail({page,heading}:{page:number;heading:string}){
 const{page:cur,go}=usePDFNavigation();
 return <button onClick={()=>go(page)} className={`w-full rounded-xl border p-3 text-left ${cur===page?"border-primary bg-pill":"border-border bg-surface hover:bg-surface-subtle"}`}>
  <div className="mb-2 space-y-1">{[90,100,75,95,60].map((w,i)=><div key={i} className="h-1.5 rounded bg-surface-subtle" style={{width:`${w}%`}}/>)}</div>
  <p className="text-xs font-semibold text-ink">Page {page}</p><p className="truncate text-xs text-muted">{heading}</p></button>}
