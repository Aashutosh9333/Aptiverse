"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { useAILessonGeneration } from "../hooks/useAILessonGeneration";
import AIGenerationForm from "./AIGenerationForm";
import AIGenerationProgress from "./AIGenerationProgress";
import GeneratedContentPreview from "./GeneratedContentPreview";
import AIContentActions from "./AIContentActions";
export default function AILessonGenerator(){
  const s=useLessonEditorStore(); const gen=useAILessonGeneration();
  return <div className="space-y-4">
    <AIGenerationForm busy={gen.busy} onGenerate={(topic,level)=>gen.generate(topic,level,blocks=>s.set({generated:blocks}))}/>
    <AIGenerationProgress step={gen.step}/>
    {s.generated&&<><GeneratedContentPreview blocks={s.generated}/>
      <AIContentActions onAccept={()=>{s.addBlocks(s.generated??[]);s.set({generated:null,dialog:null,tab:"content"});s.notify("Simulated AI draft accepted into the lesson — review every block.");}}
        onDiscard={()=>s.set({generated:null})}/></>}
  </div>;
}
