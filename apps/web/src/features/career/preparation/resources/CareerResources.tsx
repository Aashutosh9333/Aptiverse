"use client";import {card} from "../components/career-ui";
import {useState} from "react";import {usePrep} from "../store/preparation-ui.store";
import {CareerResourceCard} from "./CareerResourceCard";import {CareerResourceFilters} from "./CareerResourceFilters";
export function CareerResources({compact}:{compact?:boolean}){const resources=usePrep(s=>s.resources);const mode=usePrep(s=>s.mode);const [kind,setKind]=useState("All");
 if(compact)return <section className={card}><h3 className="font-display font-bold text-ink">Recommended Career Resources{mode==="live"?" (demo catalogue)":""}</h3>
  <div className="mt-2 space-y-2">{resources.slice(0,4).map(r=><p key={r.id} className="flex justify-between text-sm text-ink">{r.title}<span className="text-muted">↗</span></p>)}</div></section>;
 const rows=kind==="All"?resources:kind==="Saved"?resources.filter(r=>r.saved):resources.filter(r=>r.kind===kind);
 return <div className="space-y-4"><section className={card}><h3 className="font-display text-lg font-bold text-ink">Career Resources</h3>
 <p className="mb-3 text-sm text-muted">Handbooks, practice sets and checklists for your target role (demo catalogue).</p>
 <CareerResourceFilters value={kind} onChange={setKind}/></section>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{rows.map(r=><CareerResourceCard key={r.id} resource={r}/>)}</div>
 {rows.length===0&&<p className="text-center text-sm text-muted">No resources here yet — star a resource to save it.</p>}</div>}
