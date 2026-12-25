"use client";
import { CheckCircle2, Circle } from "lucide-react";
import type { ContentReview } from "../types/contentReview.types";
export function ReviewCriteria({ review }: { review: ContentReview }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {review.criteria.map((c) => (
        <li key={c.label} className="flex items-center gap-2 text-ink">
          {c.met ? <CheckCircle2 size={16} className="text-success" /> : <Circle size={16} className="text-muted" />}
          {c.label}
          <span className="text-xs text-muted">{c.met ? "Met" : "Pending"}</span>
        </li>
      ))}
    </ul>
  );
}
