"use client";
export function SourceGroundedResponse({text}:{text:string}){
 return <div className="rounded-xl bg-surface-subtle p-3 text-sm text-ink"><p>{text}</p>
 <p className="mt-2 text-xs text-muted">Sources: sample passage A01 · Section 3.2.1 · Page 4</p></div>}
