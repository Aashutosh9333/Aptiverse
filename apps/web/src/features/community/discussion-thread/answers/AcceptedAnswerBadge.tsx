import { CheckCircle2 } from "lucide-react";
export function AcceptedAnswerBadge() {
  return <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-strong"><CheckCircle2 size={13} aria-hidden />Accepted Answer</span>;
}
