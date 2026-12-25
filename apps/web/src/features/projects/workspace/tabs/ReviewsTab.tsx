import Link from "next/link";
import type { SubmissionView } from "../types/workspace.types";

export interface ReviewsTabProps {
  submission: SubmissionView | null;
  verified: boolean;
  onSubmit: () => void;
  onViewFeedback: () => void;
}

export function ReviewsTab({ submission, verified, onSubmit, onViewFeedback }: ReviewsTabProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold">Reviews</h2>
      {!submission ? (
        <p className="mt-2 text-sm text-muted">No review submitted yet. Complete required checks, then Submit for Review — accepted work generates a verified evidence record. 100% task progress alone is not evidence.</p>
      ) : (
        <div className="mt-2 space-y-2 text-sm text-muted">
          <p>Submission <b className="text-ink">{submission.id}</b> · Status: <b className="text-ink">{submission.status}</b> · {submission.revisions.length} revision(s)</p>
          {submission.revisions.map((r) => (
            <p key={r.id}>Revision {r.n}: {r.summary}</p>
          ))}
          {submission.feedback.length ? (
            <ul className="space-y-1">
              {submission.feedback.map((f) => (
                <li key={f.id}>• <b className="text-ink">{f.category}:</b> {f.text}{f.resolved ? " (resolved)" : ""}</li>
              ))}
            </ul>
          ) : <p>No reviewer feedback yet.</p>}
          {verified && submission.evidence ? (
            <p className="font-semibold text-success-strong">
              Verified by {submission.evidence.reviewerName} ({submission.evidence.criteriaPassed}/10 criteria).{" "}
              <Link href={`/evidence/${submission.evidence.id.toLowerCase()}`} className="underline">View evidence</Link>
            </p>
          ) : null}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={onSubmit} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Submit for Review</button>
        <button onClick={onViewFeedback} className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">View review feedback</button>
        {submission ? (
          <Link href={`/reviews/${submission.id.toLowerCase()}`} className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">Open review workspace</Link>
        ) : null}
      </div>
    </article>
  );
}
