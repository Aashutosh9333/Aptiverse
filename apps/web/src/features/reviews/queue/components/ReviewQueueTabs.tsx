"use client";
import { REVIEW_TABS } from "../data/reviewQueue.constants";
import type { QueueSummary, ReviewTab } from "../types/reviewQueue.types";

interface Props {
  tab: ReviewTab;
  onTabChange: (tab: ReviewTab) => void;
  summary: QueueSummary | null;
}
export function ReviewQueueTabs({ tab, onTabChange, summary }: Props) {
  const counts: Partial<Record<ReviewTab, number>> = summary
    ? {
        "All Pending": summary.counts.pending,
        Unassigned: summary.counts.unassigned,
        "Assigned to Me": summary.counts.assignedToMe,
        Resubmissions: summary.counts.resubmissions,
        Completed: summary.counts.completed,
      }
    : {};
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Review queue sections">
      {REVIEW_TABS.map((t) => (
        <button
          key={t}
          role="tab"
          aria-selected={tab === t}
          onClick={() => onTabChange(t)}
          className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === t ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}
        >
          {t}{counts[t] !== undefined ? ` (${counts[t]})` : ""}
        </button>
      ))}
    </div>
  );
}
