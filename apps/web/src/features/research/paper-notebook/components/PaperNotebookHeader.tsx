"use client";
import {ArrowLeft,Download,Focus,MoreHorizontal,Quote,Share2,Sparkles,Star} from "lucide-react";
import Link from "next/link";
import {paper} from "../data/notebook.mock";
import {useNotebookStore} from "../store/notebook-ui.store";
import {usePdfStore} from "../store/pdf-viewer.store";
import {btn,btnPrimary,chip} from "./notebook-ui";
import {PaperMetadataBar} from "./PaperMetadataBar";
export function PaperNotebookHeader(){
 const{favorite,set,notify}=useNotebookStore();const setPdf=usePdfStore(s=>s.set);
 return <header className="border-b border-border bg-surface px-4 py-3">
  <div className="mb-2 flex flex-wrap items-center gap-3 text-sm text-muted">
   <Link href="/research" className="inline-flex items-center gap-1 font-medium text-ink hover:text-primary"><ArrowLeft size={16}/>Back to Research Collection</Link>
   <span aria-hidden>|</span><span>Research / Artificial Intelligence / <span className="text-ink">Paper Notebook</span></span></div>
  <div className="flex flex-wrap items-start justify-between gap-3">
   <div><div className="flex flex-wrap items-center gap-2"><h1 className="font-display text-2xl font-bold text-ink">{paper.title}</h1><span className={chip}>{paper.venue} {paper.year}</span></div>
   <p className="mt-1 text-sm text-muted">{paper.authors} · {paper.venue} · {paper.year} · {paper.identifier} · {paper.type}</p>
   <div className="mt-2"><PaperMetadataBar/></div></div>
   <div className="flex flex-wrap gap-2">
    <button className={btn} onClick={()=>{set({favorite:!favorite});notify(favorite?"Removed from favorites":"Added to favorites")}}><Star size={15} className={favorite?"fill-warning text-warning":""}/>Favorite</button>
    <button className={btn} onClick={()=>set({dialog:"cite"})}><Quote size={15}/>Cite</button>
    <button className={btn} onClick={()=>set({dialog:"share"})}><Share2 size={15}/>Share</button>
    <button className={btn} onClick={()=>set({dialog:"export"})}><Download size={15}/>Export</button>
    <button className={btn} onClick={()=>setPdf({focus:true})}><Focus size={15}/>Focus Mode</button>
    <button className={btn} aria-label="More actions" onClick={()=>set({dialog:"more"})}><MoreHorizontal size={15}/></button>
    <button className={btnPrimary} onClick={()=>set({rightTab:"ai"})}><Sparkles size={15}/>AI Paper Assistant</button>
   </div></div></header>}
