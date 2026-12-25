import { EVIDENCE_METRICS } from "../data/record.mock";

/** P12 summary metric cards: criteria, skills, rounds, artifacts. */
export function EvidenceMetrics() {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {EVIDENCE_METRICS.map(({ label, value, sub }) => (
        <article key={label} className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-1 font-display text-3xl font-bold">{value}</p>
          <p className="mt-1 text-xs text-muted">{sub}</p>
        </article>
      ))}
    </div>
  );
}
