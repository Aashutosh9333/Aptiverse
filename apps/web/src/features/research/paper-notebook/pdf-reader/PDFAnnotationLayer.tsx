"use client";import {useNotebookStore} from "../store/notebook-ui.store";
export function PDFAnnotationLayer({page}:{page:number}){
 const anns=useNotebookStore(s=>s.annotations).filter(a=>a.page===page);
 return <div aria-hidden className="pointer-events-none absolute right-3 top-14 flex flex-col gap-1">
  {anns.slice(0,4).map(a=><span key={a.id} className="rounded bg-pill px-1.5 py-0.5 text-[10px] font-bold text-primary-strong">{a.code}</span>)}</div>}
