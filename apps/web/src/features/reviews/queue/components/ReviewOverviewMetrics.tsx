"use client";
import { CheckCircle2, Clock, Inbox, RefreshCcw } from "lucide-react";
import type { QueueSummary } from "../types/reviewQueue.types";

/** Real queue counts + measured turnaround (— until a review completes). */
export function ReviewOverviewMetrics({
  summary,
  avgReviewTime,
}: {
  summary: QueueSummary | null;
  avgReviewTime: string;
}) {
  const c = summary?.counts;
  const metrics = [
    { icon: Inbox, label: "Pending Reviews", value: c ? String(c.pending) : "—", sub: c ? `${c.unassigned} unassigned · ${c.overdue} overdue` : "Loading…", subCls: "text-muted" },
    { icon: Clock, label: "My Active Reviews", value: c ? String(c.assignedToMe) : "—", sub: c ? `${c.inReview} in progress` : "Loading…", subCls: "text-primary" },
    { icon: RefreshCcw, label: "Resubmissions", value: c ? String(c.resubmissions) : "—", sub: "Awaiting re-review", subCls: "text-primary" },
    { icon: CheckCircle2, label: "My Completed Reviews", value: c ? String(c.completed) : "—", sub: "All time", subCls: "text-success" },
    { icon: Clock, label: "Avg. Review Time", value: avgReviewTime, sub: "Assignment → decision", subCls: "text-muted" },
  ];
  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Review overview">
      {metrics.map((m) => (
        <article key={m.label} className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">{m.label}</p>
            <m.icon size={16} className="text-primary" />
          </div>
          <p className="mt-2 font-display text-[26px] font-bold leading-none">{m.value}</p>
          <p className={`mt-1 text-xs font-medium ${m.subCls}`}>{m.sub}</p>
        </article>
      ))}
    </section>
  );
}
