import { TECH_TAGS } from "../data/record.mock";

interface EvidenceHeaderProps {
  evidenceId: string;
}

/** P12 record hero: identity badges, title, contributor/issuance meta. */
export function EvidenceHeader({ evidenceId }: EvidenceHeaderProps) {
  return (
    <div className="mt-5 max-w-3xl">
      <p className="flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{evidenceId}</span>
        <span className="rounded-full bg-success-soft px-2.5 py-1 font-bold text-success-strong">Engineering Contribution</span>
        <span className="rounded-full bg-pill px-2.5 py-1 font-bold text-primary-strong">Review-Backed Evidence</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">Reusable Course Progress Component</h1>
      <p className="mt-2 text-muted">
        Engineering evidence documenting the implementation, technical review and acceptance of a reusable React component.
      </p>
      <p className="mt-3 text-sm text-muted">
        Contributor: <b className="text-ink">Alex Morgan</b> · Project: Aptiverse Learning Platform<br />
        Accepted revision: v2 · Issued: Dec 24, 2026 · Task reference: APT-104<br />
        Evidence source: Aptiverse-managed contribution
      </p>
      <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
        {TECH_TAGS.map((t) => (
          <span key={t} className="rounded-md bg-pill px-2 py-0.5 font-semibold text-primary-strong">{t}</span>
        ))}
      </p>
    </div>
  );
}
