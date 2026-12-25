"use client";
import MonacoCodeEditor from "../code-editor/MonacoCodeEditor";
import { labelCls } from "../components/LessonEditorLayout";
export default function StarterCodeEditor({code,onChange}:{code:string;onChange:(v:string)=>void}){
  return <div><label className={labelCls}>Starter code (Monaco)</label><MonacoCodeEditor code={code} language="javascript" height={160} onChange={onChange}/></div>;
}
