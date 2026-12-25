"use client";
import { useState } from "react";
import { useLessonReview } from "../hooks/useLessonReview";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btnPrimary,inputCls,labelCls } from "../components/LessonEditorLayout";
export default function ReviewFeedback(){
  const {add}=useLessonReview(); const s=useLessonEditorStore(); const [text,setText]=useState("");
  const selected=s.doc.blocks.find(b=>b.id===s.selectedBlockId);
  return <div>
    <label className={labelCls}>Add comment on selected block{selected?` (${selected.title??selected.type})`:""}</label>
    <textarea className={inputCls} rows={3} value={text} onChange={e=>setText(e.target.value)} placeholder="Review feedback…"/>
    <button className={btnPrimary+" mt-2"} disabled={!text.trim()||!selected} onClick={()=>{if(selected){add(selected.id,text.trim());setText("");}}}>Add Comment</button>
  </div>;
}
