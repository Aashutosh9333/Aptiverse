import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { contributionJourney } from "../data/record.mock";

interface ContributionJourneyProps {
  evidenceId: string;
}

/** P12 Contribution Journey timeline, claim → evidence issued. */
export function ContributionJourney({ evidenceId }: ContributionJourneyProps) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Contribution Journey</h2>
        <Link href="/submissions/sub-1042" className="flex items-center gap-1 text-sm font-semibold text-primary">
          View Complete Submission Timeline <ArrowRight size={14} />
        </Link>
      </div>
      <ol className="relative mt-5 space-y-4 before:absolute before:bottom-2 before:left-[6px] before:top-2 before:w-px before:bg-border">
        {contributionJourney(evidenceId).map(({ label, when, last }) => (
          <li key={label} className="relative flex items-center justify-between gap-3 pl-8">
            <span className={`absolute left-0 h-3.5 w-3.5 rounded-full border-[3px] border-surface ${last ? "bg-success" : "bg-primary"}`} />
            <span className={last ? "font-semibold" : "text-muted"}>{label}</span>
            <span className="text-xs text-muted">{when}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
