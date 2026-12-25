import { CheckCircle2, Circle, X } from "lucide-react";
import { validateSubmissionReadiness } from "../utils/validateSubmissionReadiness";
import type { SubmissionCheck, SubmissionView } from "../types/workspace.types";

export interface ReviewFeedbackDrawerProps {
  checks: SubmissionCheck[];
  submission: SubmissionView | null;
  onClose: () => void;
  onSubmit: () => void;
}

export function ReviewFeedbackDrawer({ checks, submission, onClose, onSubmit }: ReviewFeedbackDrawerProps) {
  const readiness = validateSubmissionReadiness(checks);
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label="Review Feedback" onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Review Feedback</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <div className="mt-3 space-y-3 text-sm">
          {!submission ? (
            <p className="text-muted">No review submitted yet. Reviewer feedback will appear here after submission — accepted work generates a verified evidence record.</p>
          ) : submission.feedback.length === 0 ? (
            <p className="text-muted">Submission {submission.id} is {submission.status}. No reviewer feedback yet.</p>
          ) : (
            <ul className="space-y-2">
              {submission.feedback.map((f) => (
                <li key={f.id} className="rounded-xl border border-border p-3">
                  <b>{f.category}</b>
                  <p className="mt-1 text-muted">{f.text}</p>
                  {f.response ? <p className="mt-1">Your response: {f.response}</p> : null}
                </li>
              ))}
            </ul>
          )}
          <p className="font-semibold">Submission readiness: {readiness.passed} of {readiness.total} required checks passed</p>
          <ul className="space-y-2.5">
            {checks.map((c) => (
              <li key={c.key} className="flex gap-2">
                {c.done ? <CheckCircle2 size={17} className="shrink-0 text-success" /> : <Circle size={17} className="shrink-0 text-muted" />}
                <span className={c.done ? "" : "text-muted"}>{c.label}</span>
              </li>
            ))}
          </ul>
          <button onClick={onSubmit} className="w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">Submit for Review</button>
        </div>
      </aside>
    </div>
  );
}
