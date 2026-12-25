"use client";
import { btn,inputCls } from "../components/LessonEditorLayout";
export default function AnswerOptionEditor({options,answer,onChange,onAnswer}:{options:string[];answer:number;onChange:(o:string[])=>void;onAnswer:(i:number)=>void}){
  return <div><p className="mb-2 text-sm font-semibold text-ink">Answer options (select the correct one)</p>
    <div className="space-y-2">{options.map((o,i)=><div key={i} className="flex items-center gap-2">
      <input type="radio" name="quiz-answer" aria-label={`Option ${i+1} is correct`} checked={answer===i} onChange={()=>onAnswer(i)}/>
      <input aria-label={`Option ${i+1}`} className={inputCls} value={o} onChange={e=>onChange(options.map((x,j)=>j===i?e.target.value:x))}/>
      <button className={btn} aria-label={`Remove option ${i+1}`} disabled={options.length<=2} onClick={()=>onChange(options.filter((_,j)=>j!==i))}>✕</button>
    </div>)}</div>
    <button className={btn+" mt-2"} onClick={()=>onChange([...options,""])}>+ Add option</button></div>;
}
