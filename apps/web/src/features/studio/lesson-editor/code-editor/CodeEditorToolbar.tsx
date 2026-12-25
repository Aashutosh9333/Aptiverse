"use client";
import LanguageSelector from "./LanguageSelector";
import { btn } from "../components/LessonEditorLayout";
export default function CodeEditorToolbar({language,onLanguage,onRun,running}:{language:string;onLanguage:(v:string)=>void;onRun:()=>void;running:boolean}){
  return <div className="flex items-center gap-2">
    <LanguageSelector value={language} onChange={onLanguage}/>
    <button className={btn} disabled={running} onClick={onRun}>▶ Run</button>
    <button className={btn} onClick={()=>navigator.clipboard?.writeText("")} aria-label="Copy code placeholder" title="Use the copy button in the block header">Copy</button>
  </div>;
}
