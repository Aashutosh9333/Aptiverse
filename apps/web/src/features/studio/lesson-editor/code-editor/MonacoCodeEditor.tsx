"use client";
import dynamic from "next/dynamic";
import { monacoOptions, monacoTheme, useEditorPreferences } from "@/lib/editor-preferences";
const Editor=dynamic(()=>import("@monaco-editor/react"),{ssr:false,loading:()=><div className="flex h-[220px] items-center justify-center bg-code-surface text-sm text-white">Loading Monaco editor…</div>});
export default function MonacoCodeEditor({code,language,onChange,height=220}:{code:string;language:string;onChange:(v:string)=>void;height?:number}){
  const editorPrefs=useEditorPreferences();
  return <div className="overflow-hidden rounded-[10px] border border-border">
    <Editor height={height} language={language} theme={monacoTheme(editorPrefs)} value={code}
      onChange={v=>onChange(v??"")} options={monacoOptions(editorPrefs)}/>
  </div>;
}
