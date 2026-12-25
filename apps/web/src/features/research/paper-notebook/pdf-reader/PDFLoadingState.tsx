"use client";export function PDFLoadingState(){return <div className="space-y-3 p-8" aria-busy="true">
 {[70,95,85,60,90].map((w,i)=><div key={i} className="h-4 animate-pulse rounded bg-surface-subtle" style={{width:`${w}%`}}/>)}</div>}
