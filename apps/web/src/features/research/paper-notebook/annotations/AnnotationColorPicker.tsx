"use client";import {hlDot} from "../components/notebook-ui";import type {HighlightColor} from "../types/notebook.types";
export function AnnotationColorPicker({value,onChange}:{value:HighlightColor;onChange:(c:HighlightColor)=>void}){
 return <div className="flex gap-1.5" role="radiogroup" aria-label="Highlight color">
 {(Object.keys(hlDot) as HighlightColor[]).map(c=>
  <button key={c} role="radio" aria-checked={value===c} aria-label={c} onClick={()=>onChange(c)}
   className={`h-6 w-6 rounded-full ${hlDot[c]} ${value===c?"ring-2 ring-primary ring-offset-2 ring-offset-surface":""}`}/>)}</div>}
