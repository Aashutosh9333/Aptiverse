import { useState } from "react";
import type { ContentBlock } from "../types/contentBlock.types";
import { newBlockId } from "../store/lesson-editor-ui.store";
import { aiLessonApi } from "../services/aiLesson.api";
// Simulated generation (labelled in UI): no AI service is connected yet.
export function useAILessonGeneration(){
  const [step,setStep]=useState(0); const [busy,setBusy]=useState(false);
  const generate=(topic:string,level:string,onDone:(b:ContentBlock[])=>void)=>{
    setBusy(true); setStep(1);
    setTimeout(()=>setStep(2),500); setTimeout(()=>setStep(3),1000);
    setTimeout(()=>{ setBusy(false); setStep(0); onDone([
      {id:newBlockId(),type:"heading",title:"Generated: "+topic},
      {id:newBlockId(),type:"paragraph",text:`Simulated ${level} draft about ${topic}. Review and edit before publishing — no AI service generated this text.`},
      {id:newBlockId(),type:"callout",variant:"tip",title:"Instructor note",text:"Replace this simulated block with reviewed material."},
      {id:newBlockId(),type:"quiz",title:"Knowledge Check",text:`Which statement about ${topic} is correct?`,options:["The reviewed statement","A common misconception"],answer:0,explanation:"Edit this simulated quiz before use."},
    ]); },1500);
  };
  return {step,busy,generate,remote:aiLessonApi};
}
