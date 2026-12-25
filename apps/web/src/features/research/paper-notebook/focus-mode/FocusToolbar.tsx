"use client";
import {X} from "lucide-react";
import {usePdfStore} from "../store/pdf-viewer.store";
import {PageNavigation} from "../pdf-reader/PageNavigation";
import {ZoomControls} from "../pdf-reader/ZoomControls";
export function FocusToolbar(){
 const set=usePdfStore(s=>s.set);
 return <div className="sticky top-3 z-20 mx-auto flex w-fit items-center gap-3 rounded-xl border border-border bg-surface px-3 py-1.5 shadow-lg">
  <span className="text-xs font-bold tracking-wide text-muted">FOCUS MODE</span>
  <PageNavigation/><ZoomControls/>
  <button className="inline-flex items-center gap-1 rounded-lg bg-primary-filled px-2.5 py-1 text-sm font-semibold text-white" onClick={()=>set({focus:false})}><X size={14}/>Exit</button></div>}
