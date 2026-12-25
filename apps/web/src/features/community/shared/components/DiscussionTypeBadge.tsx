import { MODE_LABELS, type DiscussionMode } from "../types/community.types";
export function DiscussionTypeBadge({ mode }: { mode: DiscussionMode }) {
  return <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{MODE_LABELS[mode]}</span>;
}
