import type { PortfolioContribution } from "../../shared/types/portfolio.types";
export function PublicContributionCard({ contribution }: { contribution: PortfolioContribution }) {
  const c = contribution;
  return (
    <article className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-4">
      <div><p className="font-semibold">{c.title}</p><p className="text-xs text-muted">{c.repo}</p></div>
      <span className="flex gap-2">
        <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-semibold text-accent-purple">{c.status}</span>
        {c.review ? <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{c.review}</span> : null}
      </span>
    </article>
  );
}
