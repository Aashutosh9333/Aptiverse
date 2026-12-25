"use client";
import { FolderGit2, Globe, ShieldCheck } from "lucide-react";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { visibilityLabel } from "../types/portfolio.types";
import { PortfolioCompleteness } from "./PortfolioCompleteness";

export function PortfolioOverview() {
  const draft = usePortfolioDraft();
  const data = draft.data;
  if (!data) return null;
  const featured = data.projects.filter((p) => p.featured);
  const reviewBacked = featured.filter((p) => p.status === "verified").length;
  const eligibleEvidence = data.evidence.filter((e) => e.publiclyEligible).length;
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Portfolio overview">
      <PortfolioCompleteness value={draft.completeness} />
      <article className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <span className="rounded-xl bg-pill p-2.5 text-primary"><FolderGit2 size={20} /></span>
        <div>
          <p className="font-display text-lg font-bold">{featured.length} projects</p>
          <p className="text-xs text-muted">{reviewBacked} review-backed</p>
        </div>
      </article>
      <article className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <span className="rounded-xl bg-pill p-2.5 text-primary"><ShieldCheck size={20} /></span>
        <div>
          <p className="font-display text-lg font-bold">{eligibleEvidence} selected records</p>
          <p className="text-xs text-muted">Verified evidence records</p>
        </div>
      </article>
      <article className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <span className="rounded-xl bg-pill p-2.5 text-primary"><Globe size={20} /></span>
        <div>
          <p className="font-display text-lg font-bold">{visibilityLabel(data.portfolio.effectiveVisibility)}</p>
          <p className="text-xs text-muted">{data.analytics.last30Days.views} views (30 days)</p>
        </div>
        <button onClick={() => draft.setDrawer("visibility")} className="ml-auto text-sm font-semibold text-primary">
          Manage visibility
        </button>
      </article>
    </section>
  );
}
