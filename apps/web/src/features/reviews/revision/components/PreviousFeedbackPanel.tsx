import type { ReviewFeedbackItem } from "../types/revision.types";

interface Props {
  feedback: ReviewFeedbackItem[];
  currentRevisionN: number;
}

/** P11 right rail: published feedback from earlier revisions. */
export function PreviousFeedbackPanel({ feedback, currentRevisionN }: Props) {
  const resolved = feedback.filter((f) => f.resolved).length;
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display font-bold">Previous Feedback</h2>
        <span className="text-xs font-semibold text-muted">
          Before revision {currentRevisionN} · {resolved} of {feedback.length} resolved
        </span>
      </div>
      {feedback.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No feedback from earlier revisions.</p>
      ) : (
        <ul className="mt-3 space-y-2.5 text-sm">
          {feedback.map((f) => (
            <li key={f.id} className="rounded-xl bg-canvas px-3.5 py-3">
              <span className="flex items-center justify-between gap-2">
                <span><b>{f.category}</b> <span className="text-xs text-muted">· revision {f.revisionN ?? "—"} · {f.authorName}</span></span>
                <span className={`text-xs font-bold ${f.resolved ? "text-success-strong" : "text-warning-strong"}`}>
                  {f.resolved ? "Resolved" : "Open"}
                </span>
              </span>
              <span className="mt-1 block text-muted">{f.text}</span>
              {f.response ? (
                <span className="mt-1 block text-xs"><b>Contributor response:</b> {f.response}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
