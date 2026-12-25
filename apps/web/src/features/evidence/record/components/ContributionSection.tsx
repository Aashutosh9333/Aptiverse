import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** P12 Engineering Contribution: problem addressed + implementation delivered. */
export function ContributionSection() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Engineering Contribution</h2>
        <Link href="/tasks/apt-104" className="flex items-center gap-1 text-sm font-semibold text-primary">
          View Original Task — APT-104 <ArrowRight size={14} />
        </Link>
      </div>
      <p className="mt-2 leading-relaxed text-muted">
        Designed and implemented a reusable <code className="font-mono text-sm text-ink">CourseProgress</code> React
        component for the Aptiverse Learning Platform, providing consistent visual feedback, strict TypeScript
        contracts, and full keyboard/screen-reader accessibility across course cards and dashboards.
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold">Problem addressed</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Multiple learning modules previously rendered ad-hoc progress bars with inconsistent ARIA
            attributes, unhandled percentage bounds, and duplicated Tailwind styling.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">Implementation delivered</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Normalized 0–100% progress clamping utility</li>
            <li>Accessible role=&quot;progressbar&quot; semantics</li>
            <li>Responsive compact &amp; detailed variants</li>
            <li>Unit test suite with 100% branch coverage</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
