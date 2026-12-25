import type { Discussion } from "../types/discussion.types";
export function DiscussionStatusBadge({ d }: { d: Discussion }) {
  if (d.pinned) return <span className="rounded-full bg-pill px-2.5 py-0.5 text-xs font-medium text-primary-strong">📌 Pinned</span>;
  if (d.locked) return <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-muted">🔒 Locked</span>;
  if (d.acceptedAnswer) return <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success-strong">✓ Accepted Answer</span>;
  if (d.status === "unanswered") return <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted">Unanswered</span>;
  if (d.status === "trending") return <span className="rounded-full bg-pill px-2.5 py-0.5 text-xs font-medium text-accent-cyan">↗ Trending</span>;
  if (d.status === "answered") return <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success-strong">Answered</span>;
  return null;
}
