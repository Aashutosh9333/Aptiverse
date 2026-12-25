import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { submissionTechTags } from "../data/submission.mock";

/** P10 back row, status badges, title/meta block and header actions. */
export function SubmissionHeader({ submissionId }: { submissionId: string }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link href="/tasks/apt-104" className="flex items-center gap-1.5 font-semibold text-muted hover:text-ink">
          <ArrowLeft size={16} />Back to Task Brief
        </Link>
        <div className="ml-auto flex gap-2">
          <button className="rounded-[10px] border border-border bg-surface px-3.5 py-2 font-medium">My Contributions</button>
          <button aria-label="More actions" className="rounded-[10px] border border-border bg-surface px-3 py-2 font-medium">•••</button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="flex flex-wrap gap-1.5 text-xs">
            <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{submissionId}</span>
            <span className="rounded-full bg-pill px-2.5 py-1 font-bold text-primary-strong">Task APT-104</span>
            <span className="rounded-full bg-pill px-2.5 py-1 font-bold text-accent-purple">Revision 02</span>
            <span className="rounded-full bg-warning-soft px-2.5 py-1 font-bold text-warning-strong">● Under Review</span>
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">Implement Reusable Course Progress Component</h1>
          <p className="mt-2 text-muted">Track your implementation, technical feedback and contribution progress.</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-muted">aptiverse / learning-platform</span>
            <span className="text-muted">Contributor: <b className="text-ink">Alex Morgan</b></span>
            {submissionTechTags.map((t) => (
              <span key={t} className="rounded-md bg-pill px-2 py-0.5 font-semibold text-primary-strong">{t}</span>
            ))}
          </p>
          <p className="mt-2 text-sm text-muted">
            First submitted: Dec 22, 2026 · Last updated: Dec 24, 2026 · Current revision: v2<br />
            Assigned reviewer: <b className="text-ink">Sarah Chen</b>
          </p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">
            <ExternalLink size={15} />Open Pull Request
          </button>
          <Link href="/tasks/apt-104" className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:border-primary">
            View Task Brief
          </Link>
        </div>
      </div>
    </>
  );
}
