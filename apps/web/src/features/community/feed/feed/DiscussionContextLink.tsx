import type { Discussion } from "../types/discussion.types";
export function DiscussionContextLink({ d }: { d: Discussion }) {
  if (!d.contextLabel) return null;
  return <span className="text-sm font-medium text-muted">in {d.contextLabel}</span>;
}
