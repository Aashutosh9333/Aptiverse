"use client";
import { ProgressBar } from "../components/interview-ui";
import type { CriterionRating as Criterion } from "../types/interview.types";

export function CriterionRating({ criterion }: { criterion: Criterion }) {
  return (
    <div>
      <p className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink">{criterion.name}</span>
        <span className="font-display font-bold text-ink">{criterion.score != null ? `${criterion.score}/100` : "Ungraded"}</span>
      </p>
      <ProgressBar value={criterion.score ?? 0} />
      <p className="mt-1 text-xs text-muted">{criterion.note}</p>
      {criterion.weight != null ? (
        <p className="mt-0.5 text-xs text-muted">
          Weight {criterion.weight}
          {criterion.contribution != null ? ` · contributes ${Math.round(criterion.contribution * 10) / 10} to the overall score` : ""}
          {criterion.evaluator ? ` · evaluator: ${criterion.evaluator}` : ""}
        </p>
      ) : null}
    </div>
  );
}
