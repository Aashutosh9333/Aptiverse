"use client";
import { ReviewerAvailability } from "./ReviewerAvailability";

interface Props {
  available: boolean;
  onToggleAvailable: () => void;
  onOpenGuidelines: () => void;
  onOpenActivity: () => void;
}

export function ReviewQueueHeader({ available, onToggleAvailable, onOpenGuidelines, onOpenActivity }: Props) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-[28px] font-bold leading-tight">Review Queue</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">
          Evaluate real engineering work, provide actionable feedback and help developers demonstrate their practical skills.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={onOpenGuidelines} className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">
          Review Guidelines
        </button>
        <button onClick={onOpenActivity} className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">
          My Review Activity
        </button>
        <ReviewerAvailability available={available} onToggle={onToggleAvailable} />
      </div>
    </div>
  );
}
