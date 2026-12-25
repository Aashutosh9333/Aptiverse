"use client";
import { CheckCircle2 } from "lucide-react";
import type { ReviewActivityItem } from "../types/reviewQueue.types";

interface Props {
  activity: ReviewActivityItem[];
  onViewHistory: () => void;
}

export function RecentReviewActivity({ activity, onViewHistory }: Props) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold">Recent Review Activity</h2>
        <button onClick={onViewHistory} className="text-sm font-semibold text-primary">
          View Review History →
        </button>
      </div>
      {activity.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No review activity yet. Claim a review from the queue to get started.</p>
      ) : null}
      <ul className="mt-3 space-y-3">
        {activity.map((a) => (
          <li key={`${a.title}-${a.subtitle}`} className="flex gap-3 text-sm">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" />
            <span>
              <b>{a.title}</b>
              <span className="block text-xs text-muted">{a.subtitle}</span>
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
