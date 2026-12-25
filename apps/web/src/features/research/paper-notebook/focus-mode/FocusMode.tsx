"use client";
import {PDFDocument} from "../pdf-reader/PDFDocument";
import {FocusToolbar} from "./FocusToolbar";
import {TextSelectionToolbar} from "../annotations/TextSelectionToolbar";
export function FocusMode(){
 return <section className="min-w-0 flex-1 overflow-y-auto bg-canvas p-4" aria-label="Focus mode">
  <FocusToolbar/><div className="mt-4"><PDFDocument/></div>
  <div className="mt-4"><TextSelectionToolbar/></div></section>}
