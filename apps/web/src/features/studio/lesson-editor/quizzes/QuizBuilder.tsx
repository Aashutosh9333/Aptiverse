"use client";
import { useState } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { quizSchema, type QuizDraft } from "../validation/quiz.schema";
import QuestionEditor from "./QuestionEditor";
import AnswerOptionEditor from "./AnswerOptionEditor";
import QuizSettings from "./QuizSettings";
import QuizPreview from "./QuizPreview";
import { btnPrimary,inputCls,labelCls } from "../components/LessonEditorLayout";
export default function QuizBuilder(){
  const s=useLessonEditorStore();
  const block=s.doc.blocks.find(b=>b.type==="quiz");
  const [draft,setDraft]=useState<QuizDraft>({title:block?.title??"Knowledge Check",question:block?.text??"",options:block?.options??["Option A","Option B"],answer:block?.answer??0,explanation:block?.explanation??""});
  const [error,setError]=useState("");
  const save=()=>{const parsed=quizSchema.safeParse(draft);if(!parsed.success){setError(parsed.error.issues[0]?.message??"Invalid quiz");return;}
    setError(""); if(block) s.updateBlock(block.id,{title:draft.title,text:draft.question,options:draft.options,answer:draft.answer,explanation:draft.explanation});
    void import("../services/exercises.api").then(({exercisesApi})=>exercisesApi.createAssessment(s.topicId,{title:draft.title,questions:[{kind:"single",prompt:draft.question,options:draft.options,correct:draft.answer,explanation:draft.explanation}]}))
      .then(()=>s.notify("Quiz saved as a new draft assessment version. Answer keys stay server-side."))
      .catch((e:unknown)=>setError(e instanceof Error?e.message:"Save failed."));};
  return <div className="space-y-5">
    <div><label className={labelCls}>Quiz title</label><input className={inputCls} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></div>
    <QuestionEditor question={draft.question} explanation={draft.explanation} onQuestion={v=>setDraft({...draft,question:v})} onExplanation={v=>setDraft({...draft,explanation:v})}/>
    <AnswerOptionEditor options={draft.options} answer={draft.answer} onChange={v=>setDraft({...draft,options:v})} onAnswer={i=>setDraft({...draft,answer:i})}/>
    <QuizSettings/><QuizPreview draft={draft}/>
    {error&&<p className="text-sm text-error" role="alert">{error}</p>}
    <button className={btnPrimary} onClick={save}>Save Quiz</button>
  </div>;
}
