import { submissionStats } from "../data/submission.mock";

/** P10 summary stat cards (revision, acceptance criteria, feedback, review status). */
export function SubmissionStats() {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {submissionStats.map(({ label, value, sub }) => (
        <article key={label} className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-1 font-display text-3xl font-bold">{value}</p>
          <p className="mt-1 text-xs text-muted">{sub}</p>
          {label === "Acceptance Criteria" ? (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
              <div className="h-full w-4/5 rounded-full bg-success" />
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}
