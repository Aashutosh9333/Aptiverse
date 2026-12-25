import Link from "next/link";
import type { PortfolioEvidence } from "../types/portfolio.types";

export function PortfolioEvidenceCard({ evidence }: { evidence: PortfolioEvidence }) {
  const e = evidence;
  return (
    <article className={`rounded-2xl border border-border bg-surface p-5 ${e.revoked ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-bold"><span className="mr-2 text-sm font-medium text-muted">{e.id}</span>{e.title}</h3>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${e.revoked ? "bg-error-soft text-error-strong" : "bg-success-soft text-success-strong"}`}>
          {e.revoked ? "Revoked" : "Accepted"}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">{e.kind} · {e.date}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {e.skills.map((s) => <span key={s} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{s}</span>)}
      </div>
      {e.revoked
        ? <p className="mt-3 text-sm font-medium text-error-strong">This evidence record was revoked and no longer verifies the achievement.</p>
        : <p className="mt-3 flex gap-4 text-sm font-semibold text-primary">
            <Link href={`/evidence/${e.id}`}>View Evidence</Link>
            <Link href={`/evidence/${e.id}`}>View Reviewed Implementation</Link>
          </p>}
    </article>
  );
}
