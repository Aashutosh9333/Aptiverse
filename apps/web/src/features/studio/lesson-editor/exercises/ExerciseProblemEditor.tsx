"use client";
import { inputCls,labelCls } from "../components/LessonEditorLayout";
export default function ExerciseProblemEditor({title,problem,onTitle,onProblem}:{title:string;problem:string;onTitle:(v:string)=>void;onProblem:(v:string)=>void}){
  return <div className="space-y-3">
    <div><label className={labelCls}>Exercise title</label><input className={inputCls} value={title} onChange={e=>onTitle(e.target.value)}/></div>
    <div><label className={labelCls}>Problem statement</label><textarea className={inputCls} rows={4} value={problem} onChange={e=>onProblem(e.target.value)}/></div>
  </div>;
}
