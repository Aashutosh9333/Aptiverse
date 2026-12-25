"use client";import {card} from "../components/career-ui";
export function PracticeCategoryGrid({onPick}:{onPick:(c:string)=>void}){const cats=[["DSA","48/100 problems"],["JavaScript","Closures, event loop, async"],["React","Rendering, hooks, performance"],["Backend","APIs, auth, PostgreSQL"],["System Design","Scenarios and trade-offs"],["Behavioral","STAR stories and communication"]];
 return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cats.map(([t,s])=><button key={t} onClick={()=>onPick(t)} className={card+" text-left hover:bg-surface-subtle"}>
  <span className="block font-semibold text-ink">{t}</span><span className="text-sm text-muted">{s}</span></button>)}</div>}
