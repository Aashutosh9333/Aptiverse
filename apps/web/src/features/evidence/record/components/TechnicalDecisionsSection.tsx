import { TECHNICAL_DECISIONS } from "../data/record.mock";

/** P12 Technical Decisions: approach + reason for each design choice. */
export function TechnicalDecisionsSection() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h2 className="font-display text-lg font-bold">Technical Decisions</h2>
      <ol className="mt-4 space-y-4">
        {TECHNICAL_DECISIONS.map(({ title, body }) => (
          <li key={title}>
            <b className="font-display">{title}</b>
            <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
