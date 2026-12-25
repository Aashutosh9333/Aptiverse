/** P12 right rail: source repository / PR reference. */
export function SourceRepositoryCard() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Source Repository</h2>
      <p className="mt-2 font-mono text-sm">aptiverse / learning-platform</p>
      <p className="mt-1 text-sm text-muted">PR #128 · Revision v2<br />a8f42c1 — Demo</p>
      <div className="mt-4 space-y-2">
        {["Open Repository", "Open Pull Request", "Copy Source Reference"].map((b) => (
          <button key={b} className="w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">{b}</button>
        ))}
      </div>
    </section>
  );
}
