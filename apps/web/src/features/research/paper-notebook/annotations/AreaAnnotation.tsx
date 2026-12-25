"use client";import {useState} from "react";
export function AreaAnnotation({label}:{label:string}){
 const[open,setOpen]=useState(false);
 return <div className="relative"><button onClick={()=>setOpen(!open)} className="absolute -right-2 -top-2 z-10 rounded-full bg-accent-purple px-2 py-0.5 text-[10px] font-bold text-white">Area</button>
 {open&&<p className="mb-2 rounded-lg bg-pill p-2 text-xs text-primary-strong">{label} — area annotation (sample anchor).</p>}</div>}
