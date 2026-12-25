import type { DiscussionType } from "../types/discussion.types";
const MAP: Record<DiscussionType, { label: string; cls: string }> = {
  question: { label: "Question", cls: "bg-pill text-primary-strong" },
  discussion: { label: "Discussion", cls: "bg-pill text-accent-purple" },
  showcase: { label: "Project Showcase", cls: "bg-success-soft text-success-strong" },
  article: { label: "Article", cls: "bg-warning-soft text-warning-strong" },
  "code-feedback": { label: "Code Feedback", cls: "bg-pill text-accent-cyan" },
  resource: { label: "Resource", cls: "bg-success-soft text-success-strong" },
};
export function DiscussionTypeBadge({ type }: { type: DiscussionType }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${MAP[type].cls}`}>{MAP[type].label}</span>;
}
