"use client";
import type {DocPage} from "../types/notebook.types";
import {useTextSelection} from "../hooks/useTextSelection";
import {useNotebookStore} from "../store/notebook-ui.store";
import {HighlightOverlay} from "../annotations/HighlightOverlay";
import {AnnotationMarker} from "../annotations/AnnotationMarker";
import {AreaAnnotation} from "../annotations/AreaAnnotation";
import {MathRenderer} from "../mathematics/MathRenderer";
export function PDFTextLayer({doc}:{doc:DocPage}){
 const{capture}=useTextSelection();const nb=useNotebookStore();
 const pageAnns=nb.annotations.filter(a=>a.page===doc.page).slice(0,2);
 return <div onMouseUp={capture} className="select-text">
  <h2 className="mb-4 font-serif text-2xl font-bold text-ink">{doc.heading}</h2>
  {doc.paragraphs.map((p,i)=><div key={i} className="relative">
   {i===1&&pageAnns[0]&&<AnnotationMarker code={pageAnns[0].code} color={pageAnns[0].color} onClick={()=>nb.set({rightTab:"annotations"})}/>}
   {i===2&&pageAnns[1]&&<AnnotationMarker code={pageAnns[1].code} color={pageAnns[1].color} onClick={()=>nb.set({rightTab:"annotations"})}/>}
   <p className="mb-4 font-serif text-[17px] leading-8 text-ink">
    {doc.page===4&&i===1?<>{p.split("We compute")[0]}<HighlightOverlay color="yellow">We compute{p.split("We compute")[1]}</HighlightOverlay></>
     :doc.page===4&&i===2?<>{p.split("We compute")[0]}<HighlightOverlay color="blue">We compute{p.split("We compute")[1]}</HighlightOverlay></>:p}</p>
  </div>)}
  {doc.page===4&&<>
   <MathRenderer onClick={()=>nb.set({view:"math"})}/>
   <div className="relative rounded-xl border border-border p-4">
    <AreaAnnotation label="Figure 2 flow"/>
    <div className="mb-3 flex justify-between text-sm"><strong className="text-ink">Figure 2: Scaled Dot-Product Attention</strong><span className="text-muted">Conceptual Flow</span></div>
    <button onClick={()=>nb.set({view:"diagram"})} className="flex flex-wrap items-center gap-2 text-sm" aria-label="Open diagram explanation">
     {["Query (Q)","Key (K)","MatMul","Scale (1/√dk)","Softmax","MatMul","Output"].map((s,i,arr)=>
      <span key={i} className="flex items-center gap-2"><span className={`rounded-lg border px-3 py-2 font-medium ${i%2?"bg-pill text-primary-strong border-border":"bg-surface text-ink border-border"}`}>{s}</span>{i<arr.length-1&&<span className="text-muted">→</span>}</span>)}
    </button></div></>}
 </div>}
