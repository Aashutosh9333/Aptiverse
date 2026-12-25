"use client";
import { Card, ProgressBar } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
export function CohortComparison() {
  const { cohorts } = useCohorts();
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Cohort Comparison</h2>
      <p className="text-sm text-muted">Completion by cohort for program planning — not a student ranking.</p>
      <ul className="mt-4 space-y-3">
        {cohorts.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">{c.name}</span>
            <span className="flex items-center gap-3 text-muted"><span>{c.students} students</span><ProgressBar value={c.completion} /></span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
