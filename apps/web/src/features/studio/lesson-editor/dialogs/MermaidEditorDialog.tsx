"use client";
import { useState } from "react";
import { useLessonEditorStore, newBlockId } from "../store/lesson-editor-ui.store";
import { DialogShell,btn,btnPrimary } from "../components/LessonEditorLayout";
import MermaidEditor from "../diagrams/MermaidEditor";
import MermaidPreview from "../diagrams/MermaidPreview";
import DiagramValidation,{validateDiagram} from "../diagrams/DiagramValidation";
export default function MermaidEditorDialog(){
  const s=useLessonEditorStore();
  const block=s.doc.blocks.find(b=>b.id===s.selectedBlockId&&b.type==="diagram");
  const [source,setSource]=useState(block?.source??"flowchart LR\n  A[Start] --> B[End]");
  const errors=validateDiagram(source);
  const save=()=>{if(block)s.updateBlock(block.id,{source});else s.addBlocks([{id:newBlockId(),type:"diagram",title:"Diagram",source}]);
    s.set({dialog:null,tab:"content"});s.notify("Diagram saved to the draft.");};
  return <DialogShell title="Mermaid Diagram Editor" onClose={()=>s.set({dialog:null})} wide>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3"><MermaidEditor source={source} onChange={setSource}/><DiagramValidation source={source}/></div>
      <div><p className="mb-2 text-sm font-semibold text-ink">Preview</p><MermaidPreview source={source}/></div>
    </div>
    <div className="mt-4 flex gap-2"><button className={btnPrimary} disabled={!!errors.length} onClick={save}>Save Diagram</button>
    <button className={btn} onClick={()=>s.set({dialog:null})}>Cancel</button></div>
  </DialogShell>;
}
