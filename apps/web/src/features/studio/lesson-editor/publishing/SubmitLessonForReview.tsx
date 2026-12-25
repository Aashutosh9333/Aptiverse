"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { useLessonValidation } from "../hooks/useLessonValidation";
import LessonQualityChecks from "./LessonQualityChecks";
import { btn,btnPrimary,inputCls,labelCls } from "../components/LessonEditorLayout";
export default function SubmitLessonForReview(){
  const s=useLessonEditorStore(); const v=useLessonValidation(); const [note,setNote]=useState("");
  return <div className="space-y-4"><LessonQualityChecks/>
    <div><label className={labelCls}>Note for reviewers</label>
      <textarea className={inputCls} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="What changed in this revision?"/></div>
    <div className="flex gap-2">
      <button className={btnPrimary} disabled={!v.schemaOk} onClick={()=>s.submitReview(note)}>Submit for Review</button>
      <button className={btn} onClick={()=>s.set({dialog:null})}>Cancel</button></div>
    {!v.schemaOk&&<p className="text-sm text-error">Fix the document errors above before submitting.</p>}
  </div>;
}
