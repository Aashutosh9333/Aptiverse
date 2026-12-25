"use client";
import { ArrowBigDown, ArrowBigUp } from "lucide-react";
export function VoteButton({ count, active, onToggle, label, downActive, onDownvote, disabled }: {
  count: number; active: boolean; onToggle: () => void; label?: string;
  downActive?: boolean; onDownvote?: () => void; disabled?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <button onClick={onToggle} disabled={disabled} aria-pressed={active} aria-label={label ?? "Upvote"}
        title={disabled ? "You cannot vote on your own post" : "Upvote (+2 community reputation for the author)"}
        className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-medium transition ${active ? "bg-pill text-primary-strong" : "bg-surface-subtle text-ink hover:bg-pill"}`}>
        <ArrowBigUp size={16} aria-hidden /> {count}
      </button>
      {onDownvote ? (
        <button onClick={onDownvote} disabled={disabled} aria-pressed={Boolean(downActive)} aria-label="Downvote"
          title={disabled ? "You cannot vote on your own post" : "Downvote (−1 community reputation for the author)"}
          className={`rounded-[10px] px-2 py-1.5 text-sm font-medium transition ${downActive ? "bg-error text-white" : "bg-surface-subtle text-muted hover:bg-pill"}`}>
          <ArrowBigDown size={16} aria-hidden />
        </button>
      ) : null}
    </span>
  );
}
