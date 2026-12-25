import Link from "next/link";
import type { ReviewDetail } from "../types/revision.types";

/** P11 right rail: contributor identity card. */
export function ContributorCard({ item }: { item: ReviewDetail }) {
  const initials = item.contributor.name.split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join("") || "?";
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-pill font-display font-bold text-primary-strong">{initials}</span>
        <div><b className="block">{item.contributor.name}</b><span className="text-sm text-muted">{item.kind} · {item.submissionId} · v{item.revisionN}</span></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link href={`/submissions/${item.submissionId.toLowerCase()}`} className="rounded-[10px] border border-border py-2.5 text-center text-sm font-semibold hover:border-primary">Submission Timeline</Link>
        <Link href={item.subject.contributorHref} className="rounded-[10px] border border-border py-2.5 text-center text-sm font-semibold hover:border-primary">Subject</Link>
      </div>
    </section>
  );
}
