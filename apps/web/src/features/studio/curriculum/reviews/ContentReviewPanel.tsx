"use client";
import { useContentReviews } from "../hooks/useContentReviews";
import { ReviewCriteria } from "./ReviewCriteria";
import { ReviewDecisionActions } from "./ReviewDecisionActions";
import { ReviewFeedback } from "./ReviewFeedback";
export function ContentReviewPanel() {
  const { selected } = useContentReviews();
  if (!selected) return null;
  return (
    <aside className="space-y-4 rounded-2xl border border-border bg-surface p-5" aria-label="Review detail">
      <div>
        <h3 className="font-display text-base font-bold text-ink">{selected.title}</h3>
        <p className="text-xs text-muted">{selected.id} · {selected.kind} · Submitted by {selected.submittedBy} on {selected.submitted} · Reviewer {selected.reviewer}</p>
      </div>
      <div><h4 className="mb-2 text-sm font-bold text-ink">Review Criteria</h4><ReviewCriteria review={selected} /></div>
      <div><h4 className="mb-2 text-sm font-bold text-ink">Feedback</h4><ReviewFeedback review={selected} /></div>
      <ReviewDecisionActions review={selected} />
    </aside>
  );
}
