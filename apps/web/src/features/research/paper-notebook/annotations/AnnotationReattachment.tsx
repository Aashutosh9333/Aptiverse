"use client";import {useAnnotationAnchors} from "../hooks/useAnnotationAnchors";
export function AnnotationReattachment({quote,page}:{quote:string;page:number}){
 const{resolve}=useAnnotationAnchors();const r=resolve(quote,page);
 return <span className="text-xs text-muted">{r.found?"Anchor verified in sample text layer":"Anchor needs reattachment"}</span>}
