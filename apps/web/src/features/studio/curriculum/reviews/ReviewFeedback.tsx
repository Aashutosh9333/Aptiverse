"use client";
import type { ContentReview } from "../types/contentReview.types";
export function ReviewFeedback({ review }: { review: ContentReview }) {
  if (!review.feedback.length) return <p className="text-sm text-muted">No reviewer feedback yet.</p>;
  return (
    <ul className="space-y-3">
      {review.feedback.map((f, i) => (
        <li key={i} className="rounded-xl bg-surface-subtle p-3 text-sm">
          <p className="font-semibold text-ink">{f.author} <span className="font-normal text-muted">· {f.date}</span></p>
          <p className="mt-1 text-muted">{f.text}</p>
        </li>
      ))}
    </ul>
  );
}
