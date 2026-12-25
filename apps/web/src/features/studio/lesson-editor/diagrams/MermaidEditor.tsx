"use client";
import { inputCls,labelCls } from "../components/LessonEditorLayout";
export default function MermaidEditor({source,onChange}:{source:string;onChange:(v:string)=>void}){
  return <div><label className={labelCls}>Mermaid source</label>
    <textarea aria-label="Mermaid source" className={inputCls+" min-h-40 font-mono text-[13px]"} value={source} onChange={e=>onChange(e.target.value)}/></div>;
}
