"use client";
import type { ContentBlock } from "../types/contentBlock.types";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { useCodeExecution } from "../hooks/useCodeExecution";
import MonacoCodeEditor from "../code-editor/MonacoCodeEditor";
import CodeEditorToolbar from "../code-editor/CodeEditorToolbar";
import CodeFileTabs from "../code-editor/CodeFileTabs";
import CodeOutputPanel from "../code-editor/CodeOutputPanel";
export default function CodeBlock({block,readOnly}:{block:ContentBlock;readOnly?:boolean}){
  const s=useLessonEditorStore(); const exec=useCodeExecution();
  return <div>
    <div className="flex flex-wrap items-end justify-between gap-2">
      <CodeFileTabs title={block.title??"example.js"}/>
      {!readOnly&&<CodeEditorToolbar language={block.language??"javascript"} running={exec.running}
        onLanguage={v=>s.updateBlock(block.id,{language:v})} onRun={()=>exec.run(block.code??"")}/>}
    </div>
    {readOnly?<pre className="overflow-x-auto rounded-[10px] bg-code-surface p-4 font-mono text-[13px] leading-6 text-white">{block.code}</pre>:
    <MonacoCodeEditor code={block.code??""} language={block.language??"javascript"} onChange={code=>s.updateBlock(block.id,{code})}/>}
    <CodeOutputPanel output={exec.output} running={exec.running}/>
  </div>;
}
