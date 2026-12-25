/** P12 reviewer assessment: Sarah Chen's acceptance summary. */
export function ReviewerAssessment() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-pill font-display font-bold text-primary-strong">SC</span>
        <div className="flex-1">
          <b className="block">Sarah Chen</b>
          <span className="text-sm text-muted">Technical Reviewer · Frontend Engineering</span>
        </div>
        <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success-strong">Accepted</span>
        <span className="text-xs text-muted">Dec 24, 2026 · REV-1042-02</span>
      </div>
      <p className="mt-4 leading-relaxed text-muted">
        Revision 2 cleanly addresses all accessibility and edge-case feedback from the initial review.
        The normalization helper is well tested and the component API integrates seamlessly with existing course cards.
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold">Demonstrated strengths</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Clean separation of normalization logic</li>
            <li>Thorough ARIA progressbar compliance</li>
            <li>100% unit test branch coverage</li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Recommended future improvements</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Consider adding indeterminate loading state</li>
            <li>Optional tooltip slot for module breakdown</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
