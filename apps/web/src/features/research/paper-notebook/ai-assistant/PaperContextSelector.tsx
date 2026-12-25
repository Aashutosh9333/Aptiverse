"use client";import {useState} from "react";
export function PaperContextSelector(){const[v,setV]=useState("Section 3.2.1");
 return <label className="text-xs text-muted">Context <select aria-label="Assistant context" value={v} onChange={e=>setV(e.target.value)}
 className="ml-1 rounded-lg border border-border bg-surface px-2 py-1 text-sm text-ink">
 {["Whole paper","Section 3.2.1","Current page","My notes"].map(o=><option key={o}>{o}</option>)}</select></label>}
