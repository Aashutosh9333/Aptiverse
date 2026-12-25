import type { QuestionStatus } from "../types/community.types";
const STYLES: Record<QuestionStatus, string> = {
  unanswered: "bg-warning-soft text-warning-strong", answered: "bg-pill text-primary-strong",
  solved: "bg-success-soft text-success-strong", locked: "bg-surface-subtle text-muted",
  removed: "bg-error-soft text-error-strong",
};
const LABELS: Record<QuestionStatus, string> = {
  unanswered: "Unanswered", answered: "Answered", solved: "Solved", locked: "Locked", removed: "Removed",
};
export function QuestionStatusBadge({ status }: { status: QuestionStatus }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STYLES[status]}`}>{LABELS[status]}</span>;
}
