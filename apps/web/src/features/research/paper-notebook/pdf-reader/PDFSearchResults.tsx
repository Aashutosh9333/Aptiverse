"use client";import {usePDFNavigation} from "../hooks/usePDFNavigation";
export function PDFSearchResults({results}:{results:{page:number;snippet:string}[]}){
 const{go}=usePDFNavigation();
 if(!results.length)return <p className="p-3 text-sm text-muted">No matches in the sample text layer.</p>;
 return <ul className="max-h-56 overflow-y-auto">{results.map((r,i)=>
  <li key={i}><button onClick={()=>go(r.page)} className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-subtle">
   <span className="font-semibold text-primary">Page {r.page}</span> <span className="text-muted">{r.snippet}</span></button></li>)}</ul>}
