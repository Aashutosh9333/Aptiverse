"use client";import {useState} from "react";
import {useAnnotations} from "../hooks/useAnnotations";
import {AnnotationCard} from "./AnnotationCard";import {AnnotationFilters} from "./AnnotationFilters";
export function AnnotationManager(){
 const{annotations}=useAnnotations();const[f,setF]=useState("All");
 const list=f==="All"?annotations:annotations.filter(a=>a.color===f);
 return <div className="space-y-3"><AnnotationFilters value={f} onChange={setF}/>
  {list.length?list.map(a=><AnnotationCard key={a.id} a={a}/>):<p className="text-sm text-muted">No annotations with this color yet. Select text in the document to create one.</p>}</div>}
