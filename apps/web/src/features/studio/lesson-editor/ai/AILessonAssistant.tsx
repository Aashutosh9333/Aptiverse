"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { btn,btnSoft } from "../components/LessonEditorLayout";
const SUGGESTIONS=[
  {label:"Add a common-mistakes callout",type:"callout" as const},
  {label:"Add a summary block",type:"summary" as const},
  {label:"Add a knowledge-check quiz",type:"quiz" as const},
  {label:"Add a diagram block",type:"diagram" as const},
];
export default function AILessonAssistant(){
  const s=useLessonEditorStore();
  return <div className="space-y-4">
    <p className="text-sm text-muted">Template assistant (simulation) — suggestions insert editable draft blocks. No AI provider is connected (B17); the instructor stays in control.</p>
    <div className="space-y-2">{SUGGESTIONS.map(x=>
      <button key={x.label} className={btn+" w-full justify-start"} onClick={()=>{s.insertBlock(x.type,s.selectedBlockId??undefined);s.set({tab:"content"});}}>✦ {x.label}</button>)}</div>
    <button className={btnSoft+" w-full justify-center"} onClick={()=>s.set({dialog:"ai-generator"})}>Open AI Lesson Generator</button>
  </div>;
}
