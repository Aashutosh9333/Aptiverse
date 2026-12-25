interface Props {
  passed: number;
  evaluated: number;
  requiredTotal: number;
  revisionCount: number;
  previousResolved: number;
  previousTotal: number;
  draftSaved: boolean;
  finalized: boolean;
}

/** P11 progress metric cards from real rubric/feedback state. */
export function ReviewMetrics({ passed, evaluated, requiredTotal, revisionCount, previousResolved, previousTotal, draftSaved, finalized }: Props) {
  const metrics: [string, string, string, number][] = [
    ["Acceptance Criteria", `${passed}/${requiredTotal}`, `${evaluated} evaluated`, requiredTotal ? (passed / requiredTotal) * 100 : 0],
    ["Revisions", String(revisionCount), "Immutable history", 100],
    ["Previous Feedback", `${previousResolved}/${previousTotal}`, "Resolved by reviewer", previousTotal ? (previousResolved / previousTotal) * 100 : 100],
    ["Review Draft", finalized ? "Finalized" : "In Progress", finalized ? "Immutable" : draftSaved ? "Draft saved ✓" : "Unsaved changes", finalized ? 100 : 60],
  ];
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(([label, value, sub, pct]) => (
        <article key={label} className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-1 font-display text-2xl font-bold">{value} <span className="text-xs font-medium text-muted">{sub}</span></p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
            <div className="h-full rounded-full bg-primary-filled transition-all" style={{ width: `${pct}%` }} />
          </div>
        </article>
      ))}
    </div>
  );
}
