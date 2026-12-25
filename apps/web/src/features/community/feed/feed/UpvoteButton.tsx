"use client";
import { useDiscussionActions } from "../hooks/useDiscussionActions";
import type { Discussion } from "../types/discussion.types";
export function UpvoteButton({ d }: { d: Discussion }) {
  const { vote } = useDiscussionActions();
  return (
    <span className="inline-flex items-center gap-1">
      <button onClick={() => vote(d, 1)} disabled={d.mine} aria-pressed={d.myVote === 1}
        aria-label={`Upvote, score ${d.upvotes}`}
        title={d.mine ? "You cannot vote on your own post" : "Upvote (+2 community reputation for the author)"}
        className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-medium ${d.myVote === 1 ? "bg-primary-filled text-white" : "bg-surface-subtle text-ink hover:bg-pill"}`}>
        ↑ {d.upvotes}
      </button>
      <button onClick={() => vote(d, -1)} disabled={d.mine} aria-pressed={d.myVote === -1}
        aria-label="Downvote" title={d.mine ? "You cannot vote on your own post" : "Downvote (−1 community reputation for the author)"}
        className={`rounded-[10px] px-2 py-1.5 text-sm font-medium ${d.myVote === -1 ? "bg-error text-white" : "bg-surface-subtle text-muted hover:bg-pill"}`}>
        ↓
      </button>
    </span>
  );
}
