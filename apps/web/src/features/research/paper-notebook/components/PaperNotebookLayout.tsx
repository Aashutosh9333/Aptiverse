"use client";
import type {ReactNode} from "react";
import {DocumentNavigation} from "../navigation/DocumentNavigation";
import {ResearchNotebookPanel} from "../notes/ResearchNotebookPanel";
import {usePdfStore} from "../store/pdf-viewer.store";
export function PaperNotebookLayout({children}:{children:ReactNode}){
 const focus=usePdfStore(s=>s.focus);
 if(focus)return <div className="flex min-h-0 flex-1">{children}</div>;
 return <div className="flex min-h-0 flex-1"><DocumentNavigation/>{children}<ResearchNotebookPanel/></div>}
