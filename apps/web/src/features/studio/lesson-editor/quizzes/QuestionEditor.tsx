"use client";
import { inputCls,labelCls } from "../components/LessonEditorLayout";
export default function QuestionEditor({question,explanation,onQuestion,onExplanation}:{question:string;explanation:string;onQuestion:(v:string)=>void;onExplanation:(v:string)=>void}){
  return <div className="space-y-3">
    <div><label className={labelCls}>Question</label><textarea className={inputCls} rows={2} value={question} onChange={e=>onQuestion(e.target.value)}/></div>
    <div><label className={labelCls}>Explanation shown after answering</label><textarea className={inputCls} rows={2} value={explanation} onChange={e=>onExplanation(e.target.value)}/></div>
  </div>;
}
