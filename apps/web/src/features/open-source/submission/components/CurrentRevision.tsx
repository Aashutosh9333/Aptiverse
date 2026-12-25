import {
  currentRevisionMeta, currentRevisionSummary, technicalDecisions,
} from "../data/submission.mock";

/** P10 current revision (v2) detail card; revisions are immutable. */
export function CurrentRevision() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Current Revision — v2</h2>
        <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs font-bold text-warning-strong">Under Review</span>
      </div>
      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        {currentRevisionMeta.map(([k, v]) => (
          <div key={k}><p className="text-xs text-muted">{k}</p><b className="break-all">{v}</b></div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold">Implementation summary</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
            {currentRevisionSummary.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Technical decisions</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
            {technicalDecisions.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">View Full Revision</button>
        <button className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">Open Pull Request</button>
        <button className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">Compare Revisions</button>
      </div>
      <p className="mt-3 text-xs text-muted">Revisions are immutable — v1 stays exactly as reviewed. New work becomes v3.</p>
    </section>
  );
}
