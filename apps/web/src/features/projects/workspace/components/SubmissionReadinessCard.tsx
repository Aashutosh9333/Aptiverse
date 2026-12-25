import { CheckCircle2, Circle } from "lucide-react";
import { validateSubmissionReadiness } from "../utils/validateSubmissionReadiness";
import type { SubmissionCheck } from "../types/workspace.types";

export interface SubmissionReadinessCardProps {
  checks: SubmissionCheck[];
  onViewRequirements: () => void;
}

export function SubmissionReadinessCard({ checks, onViewRequirements }: SubmissionReadinessCardProps) {
  const readiness = validateSubmissionReadiness(checks);
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Submission Readiness</h2>
      <p className="text-sm text-muted">{readiness.passed} of {readiness.total} required checks passed</p>
      <ul className="mt-3 space-y-2.5 text-sm">
        {checks.map((c) => (
          <li key={c.key} className="flex gap-2">
            {c.done ? <CheckCircle2 size={17} className="shrink-0 text-success" /> : <Circle size={17} className="shrink-0 text-muted" />}
            <span className={c.done ? "" : "text-muted"}>{c.label}</span>
          </li>
        ))}
      </ul>
      <button onClick={onViewRequirements} className="mt-4 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold">View Submission Requirements</button>
    </article>
  );
}
