"use client";
import MonacoCodeEditor from "../code-editor/MonacoCodeEditor";
import { labelCls } from "../components/LessonEditorLayout";
export default function ReferenceSolutionEditor({code,onChange}:{code:string;onChange:(v:string)=>void}){
  return <div><label className={labelCls}>Reference solution (never shown to learners)</label><MonacoCodeEditor code={code} language="javascript" height={140} onChange={onChange}/></div>;
}
