"use client";
import type { QuestionFeedbackItem } from "../types/interview.types";

export function AnswerComparison({ item }: { item: QuestionFeedbackItem }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-xl bg-surface-subtle p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">Your answer</p>
        <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{item.yourAnswer}</p>
      </div>
      <div className="rounded-xl bg-pill/60 p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-primary-strong">Strong answer covers</p>
        {item.modelPoints.length ? (
          <ul className="mt-1 list-inside list-disc text-sm text-ink">
            {item.modelPoints.map((p) => <li key={p}>{p}</li>)}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted">No answer key is provided by the server — see the session-level evaluation criteria and improvement areas.</p>
        )}
      </div>
    </div>
  );
}
