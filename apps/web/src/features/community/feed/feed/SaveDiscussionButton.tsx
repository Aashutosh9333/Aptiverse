"use client";
import { useDiscussionActions } from "../hooks/useDiscussionActions";
import type { Discussion } from "../types/discussion.types";
export function SaveDiscussionButton({ d }: { d: Discussion }) {
  const { toggleSave } = useDiscussionActions();
  const on = d.bookmarked;
  return (
    <button onClick={() => toggleSave(d)} aria-pressed={on} aria-label={on ? "Remove from saved" : "Save discussion"}
      className={`rounded-lg px-2 py-1.5 text-sm ${on ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`}>
      {on ? "🔖 Saved" : "🔖"}
    </button>
  );
}
