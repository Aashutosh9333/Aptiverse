"use client";import {card,Badge} from "../components/career-ui";
import {useState} from "react";import {usePrep} from "../store/preparation-ui.store";import type {Question} from "../types/career.types";
import {QuestionDetailDrawer} from "./QuestionDetailDrawer";
export function TechnicalQuestionBank({category}:{category:string}){const questions=usePrep(s=>s.questions);const [sel,setSel]=useState<Question|null>(null);
 const rows=category==="All"?questions:questions.filter(q=>q.category===category||category==="DSA");
 return <section className={card}><h3 className="font-display font-bold text-ink">Technical Question Bank</h3>
 <div className="mt-3 space-y-2">{rows.map(q=><button key={q.id} onClick={()=>setSel(q)} className="flex w-full items-center gap-2 rounded-xl border border-border p-3 text-left hover:bg-surface-subtle">
  <span className="flex-1 text-sm font-medium text-ink">{q.title}</span><Badge>{q.category}</Badge><Badge>{q.difficulty}</Badge>
  {q.attempted&&<Badge tone="bg-success-soft text-success-strong">Attempted</Badge>}</button>)}</div>
 {sel&&<QuestionDetailDrawer question={sel} onClose={()=>setSel(null)}/>}</section>}
