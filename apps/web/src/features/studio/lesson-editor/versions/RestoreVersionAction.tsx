"use client";
import { useState } from "react";
import type { LessonVersion } from "../types/lessonVersion.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn } from "../components/LessonEditorLayout";
export default function RestoreVersionAction({version}:{version:LessonVersion}){
  const s=useLessonEditorStore(); const [confirm,setConfirm]=useState(false);
  if(version.status==="Draft") return null;
  return confirm?<span className="flex gap-1">
      <button className={btn} onClick={()=>{s.restoreVersion(version.id);setConfirm(false);s.set({drawer:null,tab:"content"});}}>Confirm restore</button>
      <button className={btn} onClick={()=>setConfirm(false)}>Cancel</button></span>
    :<button className={btn} onClick={()=>setConfirm(true)}>Restore into draft</button>;
}
