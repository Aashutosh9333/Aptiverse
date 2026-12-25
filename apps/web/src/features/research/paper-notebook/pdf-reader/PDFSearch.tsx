"use client";import {useMemo,useState} from "react";import {pages} from "../data/notebook.mock";
import {input} from "../components/notebook-ui";import {PDFSearchResults} from "./PDFSearchResults";
export function PDFSearch(){
 const[q,setQ]=useState("");
 const results=useMemo(()=>{if(q.trim().length<2)return[];
  return pages.flatMap(p=>p.paragraphs.filter(t=>t.toLowerCase().includes(q.toLowerCase()))
   .map(t=>({page:p.page,snippet:t.slice(0,110)+"…"})))},[q]);
 return <div className="border-b border-border bg-surface p-3">
  <input autoFocus className={input} placeholder="Search sample document text…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search document"/>
  {q.trim().length>=2&&<PDFSearchResults results={results}/>}</div>}
