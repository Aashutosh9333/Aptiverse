import { reviewBannerMeta } from "../data/submission.mock";

/** P10 "Revision 2 Is Under Review" banner with revision meta and actions. */
export function ReviewBanner() {
  return (
    <section className="rounded-2xl border border-primary/40 border-l-4 bg-pill/40 p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Revision 2 Is Under Review</h2>
        <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs font-bold text-warning-strong">In Progress</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Your updated implementation has been submitted. The reviewer will evaluate your changes
        against the task requirements and acceptance criteria.
      </p>
      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
        {reviewBannerMeta.map(([k, v]) => (
          <div key={k}><p className="text-xs text-muted">{k}</p><b>{v}</b></div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">View Current Revision</button>
        <button className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">View Previous Feedback</button>
      </div>
      <p className="mt-3 text-xs text-muted">You will receive a notification when the reviewer completes the evaluation.</p>
    </section>
  );
}
