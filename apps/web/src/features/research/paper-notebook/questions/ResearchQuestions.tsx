"use client";
import {ArrowLeft} from "lucide-react";
import {btn} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
import {ResearchQuestionCard} from "./ResearchQuestionCard";
import {ResearchQuestionEditor} from "./ResearchQuestionEditor";
export function ResearchQuestions(){
 const nb=useNotebookStore();
 return <section className="min-w-0 flex-1 overflow-y-auto bg-canvas p-5" aria-label="Research questions">
  <button className={btn} onClick={()=>nb.set({view:"reader"})}><ArrowLeft size={15}/>Back to document</button>
  <div className="mx-auto mt-4 max-w-3xl space-y-4">
   <h2 className="font-display text-2xl font-bold text-ink">Research questions</h2>
   <ResearchQuestionEditor/>
   {nb.questions.map(q=><ResearchQuestionCard key={q.id} q={q}/>)}</div></section>}
