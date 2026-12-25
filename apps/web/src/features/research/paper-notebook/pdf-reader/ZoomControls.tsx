"use client";import {Minus,Plus} from "lucide-react";import {usePDFZoom} from "../hooks/usePDFZoom";
export function ZoomControls(){const{zoom,fit,setZoom,setFit}=usePDFZoom();
 return <div className="flex items-center gap-1">
  <button aria-label="Zoom out" onClick={()=>setZoom(zoom-10)} className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><Minus size={16}/></button>
  <span className="w-12 text-center text-sm text-ink">{zoom}%</span>
  <button aria-label="Zoom in" onClick={()=>setZoom(zoom+10)} className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><Plus size={16}/></button>
  <button onClick={()=>setFit("width")} className={`rounded-lg px-2 py-1 text-xs font-medium ${fit==="width"?"bg-pill text-primary-strong":"text-muted hover:bg-surface-subtle"}`}>Fit width</button>
  <button onClick={()=>setFit("page")} className={`rounded-lg px-2 py-1 text-xs font-medium ${fit==="page"?"bg-pill text-primary-strong":"text-muted hover:bg-surface-subtle"}`}>Fit page</button></div>}
