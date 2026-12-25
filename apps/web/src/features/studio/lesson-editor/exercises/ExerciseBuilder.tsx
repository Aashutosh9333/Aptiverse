"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { exerciseSchema, type ExerciseDraft } from "../validation/exercise.schema";
import { exercisesApi } from "../services/exercises.api";
import ExerciseProblemEditor from "./ExerciseProblemEditor";
import StarterCodeEditor from "./StarterCodeEditor";
import TestCaseBuilder from "./TestCaseBuilder";
import HintEditor from "./HintEditor";
import ReferenceSolutionEditor from "./ReferenceSolutionEditor";
import ExercisePreview from "./ExercisePreview";
import { btn,btnPrimary } from "../components/LessonEditorLayout";
export default function ExerciseBuilder(){
  const s=useLessonEditorStore();
  const block=s.doc.blocks.find(b=>b.id===s.selectedBlockId&&b.type==="exercise")??s.doc.blocks.find(b=>b.type==="exercise");
  const [draft,setDraft]=useState<ExerciseDraft>({title:block?.title??"Coding Exercise",problem:block?.text??"",starterCode:block?.code??"// starter code",
    testCases:[{input:"fetchUser(42)",expected:"{ id: 42 }",visibility:"public"},{input:"fetchUser(404)",expected:"throws",visibility:"protected"}],
    hints:["Check response.ok before parsing JSON."],solution:"async function fetchUser(id){ const r=await fetch(`/api/users/${id}`); if(!r.ok) throw new Error('Request failed'); return r.json(); }"});
  const [error,setError]=useState("");
  const save=()=>{const parsed=exerciseSchema.safeParse(draft);if(!parsed.success){setError(parsed.error.issues[0]?.message??"Invalid exercise");return;}
    setError(""); if(block) s.updateBlock(block.id,{title:draft.title,text:draft.problem,code:draft.starterCode});
    void exercisesApi.create(s.topicId,{title:draft.title,problem:draft.problem,instructions:draft.problem,starterCode:draft.starterCode,hints:draft.hints,referenceSolution:draft.solution,
      publicTests:draft.testCases.filter(t=>t.visibility==="public").map(t=>({name:"",input:t.input,expected:t.expected})),
      privateTests:draft.testCases.filter(t=>t.visibility!=="public").map(t=>({name:"",input:t.input,expected:t.expected}))})
      .then(()=>{s.set({drawer:null});s.notify("Exercise saved as a new draft version. Private tests stay author-only.");})
      .catch((e:unknown)=>setError(e instanceof Error?e.message:"Save failed."));};
  return <div className="space-y-5">
    <ExerciseProblemEditor title={draft.title} problem={draft.problem} onTitle={v=>setDraft({...draft,title:v})} onProblem={v=>setDraft({...draft,problem:v})}/>
    <StarterCodeEditor code={draft.starterCode} onChange={v=>setDraft({...draft,starterCode:v})}/>
    <TestCaseBuilder cases={draft.testCases} onChange={v=>setDraft({...draft,testCases:v})}/>
    <HintEditor hints={draft.hints} onChange={v=>setDraft({...draft,hints:v})}/>
    <ReferenceSolutionEditor code={draft.solution} onChange={v=>setDraft({...draft,solution:v})}/>
    <ExercisePreview draft={draft}/>
    {error&&<p className="text-sm text-error" role="alert">{error}</p>}
    <div className="flex gap-2"><button className={btnPrimary} onClick={save}>Save Exercise</button>
    <button className={btn} onClick={()=>s.set({drawer:null})}>Cancel</button></div>
  </div>;
}
