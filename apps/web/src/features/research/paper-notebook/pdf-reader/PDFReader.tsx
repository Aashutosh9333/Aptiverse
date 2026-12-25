"use client";
import {usePdfStore} from "../store/pdf-viewer.store";
import {useSelectionStore} from "../store/annotation-selection.store";
import {PDFToolbar} from "./PDFToolbar";import {PDFSearch} from "./PDFSearch";import {PDFDocument} from "./PDFDocument";
import {TextSelectionToolbar} from "../annotations/TextSelectionToolbar";
import {AnnotationEditor} from "../annotations/AnnotationEditor";
import {Modal} from "../components/notebook-ui";
export function PDFReader(){
 const searchOpen=usePdfStore(s=>s.searchOpen);const{popover,set}=useSelectionStore();
 return <section className="flex min-w-0 flex-1 flex-col bg-canvas" aria-label="Document reader">
  <PDFToolbar/>{searchOpen&&<PDFSearch/>}
  <div className="flex-1 overflow-y-auto p-4"><PDFDocument/><div className="mt-4"><TextSelectionToolbar/></div></div>
  {popover&&<Modal title="Create annotation" onClose={()=>set({popover:false})}><AnnotationEditor mode="create"/></Modal>}
 </section>}
