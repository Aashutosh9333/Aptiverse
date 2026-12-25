"use client";
import { btn,inputCls } from "../components/LessonEditorLayout";
export default function HintEditor({hints,onChange}:{hints:string[];onChange:(h:string[])=>void}){
  return <div><p className="mb-2 text-sm font-semibold text-ink">Hints</p>
    <div className="space-y-2">{hints.map((h,i)=><div key={i} className="flex gap-2">
      <input aria-label={`Hint ${i+1}`} className={inputCls} value={h} onChange={e=>onChange(hints.map((x,j)=>j===i?e.target.value:x))}/>
      <button className={btn} aria-label={`Remove hint ${i+1}`} onClick={()=>onChange(hints.filter((_,j)=>j!==i))}>✕</button></div>)}</div>
    <button className={btn+" mt-2"} onClick={()=>onChange([...hints,""])}>+ Add hint</button></div>;
}
