"use client";
import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import type { RubricCriterion } from "../types/revision.types";

interface Props {
  criteria: RubricCriterion[];
  passed: number;
  requiredTotal: number;
  editable: boolean;
  busy: boolean;
  onToggleCriterion: (criterionId: string, currentlyPassed: boolean) => void;
  onCriterionFeedback: (criterionId: string, score: number, feedback: string) => void;
}

/** P11 right rail: versioned rubric criteria with pass/fail + feedback. */
export function AcceptanceCriteriaPanel({ criteria, passed, requiredTotal, editable, busy, onToggleCriterion, onCriterionFeedback }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState("");
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display font-bold">Acceptance Criteria</h2>
        <span className="text-xs font-semibold text-muted">{passed} of {requiredTotal} required passed</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
        <div className="h-full rounded-full bg-primary-filled transition-all" style={{ width: `${requiredTotal ? (passed / requiredTotal) * 100 : 0}%` }} />
      </div>
      <ul className="mt-4 space-y-2">
        {criteria.map((c) => {
          const done = Boolean(c.result?.passed);
          const evaluated = c.result !== null;
          return (
            <li key={c.id} className={`rounded-xl border px-3 py-2.5 ${done ? "border-success/40 bg-success-soft/60" : evaluated ? "border-error/40 bg-error-soft/40" : "border-border"}`}>
              <div className="flex items-start gap-2">
                <button
                  disabled={!editable || busy}
                  onClick={() => onToggleCriterion(c.id, done)}
                  aria-label={`${done ? "Mark not passed" : "Mark passed"}: ${c.title}`}
                  className="mt-0.5 shrink-0 disabled:opacity-60"
                >
                  {done ? <CheckCircle2 size={18} className="text-success-strong" /> : <Circle size={18} className="text-muted" />}
                </button>
                <button
                  onClick={() => { setOpenId(openId === c.id ? null : c.id); setFeedbackDraft(c.result?.feedback ?? ""); }}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block text-sm font-semibold">
                    {c.key.toUpperCase()} · {c.title}
                    {!c.required ? <span className="ml-1 text-xs font-medium text-muted">(optional)</span> : null}
                  </span>
                  <span className="block text-xs text-muted">{c.description}</span>
                  {c.result?.feedback ? (
                    <span className="mt-1 block text-xs font-medium text-warning-strong">Feedback: {c.result.feedback}</span>
                  ) : null}
                </button>
              </div>
              {openId === c.id && editable ? (
                <div className="mt-2 flex gap-2">
                  <input
                    value={feedbackDraft}
                    onChange={(e) => setFeedbackDraft(e.target.value)}
                    placeholder="Criterion feedback…"
                    aria-label={`Feedback for ${c.title}`}
                    className="min-w-0 flex-1 rounded-[10px] border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    disabled={busy}
                    onClick={() => onCriterionFeedback(c.id, c.result?.score ?? 0, feedbackDraft)}
                    className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted">
        {editable
          ? "Tap the circle to toggle pass/fail; tap a criterion to add feedback. All required criteria must pass to accept."
          : "Read-only — only the assigned reviewer can evaluate criteria. Contributor cannot self-approve."}
      </p>
    </section>
  );
}
