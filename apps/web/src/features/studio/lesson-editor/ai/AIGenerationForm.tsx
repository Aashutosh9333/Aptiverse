"use client";
import { useState } from "react";
import { btnPrimary,inputCls,labelCls } from "../components/LessonEditorLayout";
export default function AIGenerationForm({busy,onGenerate}:{busy:boolean;onGenerate:(topic:string,level:string)=>void}){
  const [topic,setTopic]=useState("Promise.all and parallel requests"); const [level,setLevel]=useState("Intermediate");
  return <div className="space-y-3">
    <div><label className={labelCls}>Topic to draft</label><input className={inputCls} value={topic} onChange={e=>setTopic(e.target.value)}/></div>
    <div><label className={labelCls}>Level</label><select className={inputCls} value={level} onChange={e=>setLevel(e.target.value)}>
      {["Beginner","Intermediate","Advanced"].map(l=><option key={l}>{l}</option>)}</select></div>
    <button className={btnPrimary} disabled={busy||!topic.trim()} onClick={()=>onGenerate(topic.trim(),level)}>{busy?"Generating…":"Generate Draft (simulated)"}</button>
    <p className="text-xs text-muted">No AI service is connected yet — this produces a labelled simulated draft for instructor review.</p>
  </div>;
}
