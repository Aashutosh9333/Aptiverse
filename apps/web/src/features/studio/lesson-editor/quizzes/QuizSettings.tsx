"use client";
import { useState } from "react";
import { inputCls,labelCls } from "../components/LessonEditorLayout";
export default function QuizSettings(){
  const [attempts,setAttempts]=useState("Unlimited"); const [shuffle,setShuffle]=useState(true);
  return <div className="grid gap-3 sm:grid-cols-2">
    <div><label className={labelCls}>Attempts allowed</label>
      <select className={inputCls} value={attempts} onChange={e=>setAttempts(e.target.value)}>{["Unlimited","3","1"].map(a=><option key={a}>{a}</option>)}</select></div>
    <label className="flex items-end gap-2 pb-2 text-sm text-ink"><input type="checkbox" checked={shuffle} onChange={e=>setShuffle(e.target.checked)}/> Shuffle options for learners</label>
  </div>;
}
