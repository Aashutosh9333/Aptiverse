"use client";
import type { ReviewerWorkload } from "../types/reviewQueue.types";
import { ReviewerAvailability } from "./ReviewerAvailability";

interface Props {
  workload: ReviewerWorkload;
  expertise: string[];
  onManagePreferences: () => void;
}

export function ReviewerWorkloadCard({ workload, expertise, onManagePreferences }: Props) {
  const { myActive, capacity, available, remaining, slots } = workload;
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <h2 className="font-display font-bold">Your Review Workload</h2>
        <span className="text-muted">Active assignments: <b className="text-ink">{myActive} of {capacity}</b></span>
        <span className="text-muted">Available capacity: <b className="text-primary-strong">{remaining} review</b></span>
        <span className="text-muted">Reviewer availability: <ReviewerAvailability available={available} variant="pill" /></span>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
        Expertise:
        {expertise.map((t) => (
          <span key={t} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink">{t}</span>
        ))}
      </p>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {slots.map((filled, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${filled ? "bg-primary-filled" : "bg-border"}`} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          You have capacity for {remaining} additional review{capacity - myActive === 1 ? "" : "s"}.
        </p>
        <button onClick={onManagePreferences} className="rounded-[10px] border border-border px-4 py-2 text-sm font-semibold">
          Manage Review Preferences
        </button>
      </div>
    </article>
  );
}
