"use client";
// The mermaid package is not installed in this repo, so this renders a
// structured fallback preview parsed from the source — labelled honestly.
export function parseDiagram(source:string){const nodes=new Map<string,string>();const edges:{from:string;to:string;label:string}[]=[];
  for(const raw of source.split("\n")){const line=raw.trim();
    const m=line.match(/([A-Za-z0-9_]+)(?:\[([^\]]+)\])?\s*-->(?:\|([^|]*)\|)?\s*([A-Za-z0-9_]+)(?:\[([^\]]+)\])?/);
    if(m){nodes.set(m[1],m[2]??nodes.get(m[1])??m[1]);nodes.set(m[4],m[5]??nodes.get(m[4])??m[4]);edges.push({from:m[1],to:m[4],label:m[3]??""});}
  } return {nodes,edges};}
export default function MermaidPreview({source}:{source:string}){
  const {nodes,edges}=parseDiagram(source);
  if(!edges.length) return <p className="text-sm text-muted">No diagram edges parsed yet. Add lines like <code className="font-mono">A[Start] --&gt; B[End]</code>.</p>;
  return <div>
    <div className="flex flex-wrap items-center gap-2">{[...nodes.entries()].map(([k,v])=>
      <span key={k} className="rounded-[10px] border border-primary/40 bg-pill px-3 py-2 text-sm font-medium text-primary-strong">{v}</span>)}</div>
    <ul className="mt-2 space-y-1 text-sm text-muted">{edges.map((e,i)=><li key={i}>{nodes.get(e.from)} → {nodes.get(e.to)}{e.label?` (${e.label})`:""}</li>)}</ul>
    <p className="mt-2 text-xs text-muted">Structured fallback preview — Mermaid rendering library is not installed yet.</p>
  </div>;
}
