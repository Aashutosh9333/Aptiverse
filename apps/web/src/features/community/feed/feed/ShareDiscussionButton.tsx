"use client";
import { useDiscussionActions } from "../hooks/useDiscussionActions";
import type { Discussion } from "../types/discussion.types";
export function ShareDiscussionButton({ d }: { d: Discussion }) {
  const { openShare } = useDiscussionActions();
  return <button onClick={() => openShare(d)} aria-label="Share discussion" className="rounded-lg px-2 py-1.5 text-sm text-muted hover:bg-surface-subtle">↗ Share</button>;
}
