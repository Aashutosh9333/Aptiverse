"use client";
import type { ExerciseDraft } from "../validation/exercise.schema";
export default function ExercisePreview({draft}:{draft:ExerciseDraft}){
  return <div className="rounded-2xl border border-success/40 bg-success-soft/50 p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-muted">Learner preview</p>
    <strong className="text-ink">⌨ {draft.title||"Untitled exercise"}</strong>
    <p className="mt-1 text-sm text-ink">{draft.problem}</p>
    <pre className="mt-2 overflow-x-auto rounded-[10px] bg-code-surface p-3 font-mono text-[13px] text-white">{draft.starterCode}</pre>
    <p className="mt-2 text-xs text-muted">{draft.testCases.filter(t=>t.visibility==="public").length} public · {draft.testCases.filter(t=>t.visibility==="protected").length} protected test cases · {draft.hints.filter(Boolean).length} hints</p>
  </div>;
}
