"use client";
import {usePDFDocument} from "../hooks/usePDFDocument";
import {usePDFZoom} from "../hooks/usePDFZoom";
import {useNotebookStore} from "../store/notebook-ui.store";
import {PDFPage} from "./PDFPage";import {PDFLoadingState} from "./PDFLoadingState";
import {btnPrimary} from "../components/notebook-ui";
export function PDFDocument(){
 const{doc}=usePDFDocument();const{zoom}=usePDFZoom();const{docState,set}=useNotebookStore();
 if(docState==="loading")return <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface"><PDFLoadingState/></div>;
 if(docState==="unavailable")return <div className="mx-auto max-w-xl rounded-xl border border-border bg-surface p-8 text-center">
  <h3 className="font-display text-lg font-bold text-ink">Document unavailable</h3>
  <p className="my-2 text-sm text-muted">The authorized document could not be loaded. Your notes and annotations are preserved. Licensing may require opening the original source.</p>
  <button className={btnPrimary} onClick={()=>set({docState:"ready"})}>Retry sample document</button></div>;
 if(docState==="error")return <div className="mx-auto max-w-xl rounded-xl border border-error bg-error-soft p-8 text-center" role="alert">
  <h3 className="font-display text-lg font-bold text-error-strong">Something went wrong</h3>
  <p className="my-2 text-sm text-error-strong">The sample document failed to load.</p>
  <button className={btnPrimary} onClick={()=>set({docState:"ready"})}>Try again</button></div>;
 return <PDFPage doc={doc} zoom={zoom}/>}
