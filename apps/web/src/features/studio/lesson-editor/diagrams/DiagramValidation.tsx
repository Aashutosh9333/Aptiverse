"use client";
import { parseDiagram } from "./MermaidPreview";
export function validateDiagram(source:string):string[]{
  const errors:string[]=[];
  if(!/^(flowchart|graph|sequenceDiagram)/m.test(source)) errors.push("Start with flowchart, graph or sequenceDiagram.");
  if(!parseDiagram(source).edges.length) errors.push("Add at least one edge like A[Start] --> B[End].");
  return errors;
}
export default function DiagramValidation({source}:{source:string}){
  const errors=validateDiagram(source);
  return errors.length?<ul className="space-y-1 text-sm text-error" role="alert">{errors.map(e=><li key={e}>• {e}</li>)}</ul>
    :<p className="text-sm text-success-strong">✓ Diagram source is valid.</p>;
}
