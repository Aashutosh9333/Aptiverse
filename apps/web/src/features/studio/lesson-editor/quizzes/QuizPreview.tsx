"use client";
import type { QuizDraft } from "../validation/quiz.schema";
export default function QuizPreview({draft}:{draft:QuizDraft}){
  return <div className="rounded-2xl border border-accent-purple/40 bg-pill/40 p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-muted">Learner preview</p>
    <strong className="text-ink">❓ {draft.title}</strong><p className="mt-1 text-sm text-ink">{draft.question}</p>
    <ul className="mt-2 space-y-1">{draft.options.map((o,i)=><li key={i} className={`rounded-[10px] border px-3 py-2 text-sm ${i===draft.answer?"border-success bg-success-soft text-success-strong":"border-border bg-surface text-ink"}`}>{o}{i===draft.answer?" ✓":""}</li>)}</ul>
  </div>;
}
