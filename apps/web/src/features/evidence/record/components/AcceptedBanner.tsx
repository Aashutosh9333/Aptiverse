import { ShieldCheck } from "lucide-react";

/** P12 acceptance banner: review-backed issuance statement. */
export function AcceptedBanner() {
  return (
    <section className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-success/40 border-l-4 bg-success-soft/50 p-5">
      <ShieldCheck size={26} className="shrink-0 text-success-strong" />
      <div className="min-w-0 flex-1">
        <h2 className="font-display font-bold text-success-strong">Engineering Contribution Accepted</h2>
        <p className="mt-1 text-sm text-muted">
          This implementation was reviewed against the task&apos;s defined engineering requirements and
          accepted through the Aptiverse contribution review process.
        </p>
      </div>
      <p className="text-xs text-muted">
        Accepted Revision: v2 · Review Reference: REV-1042-02 · Reviewer: Sarah Chen<br />
        <span className="font-semibold">Independent reviewer assessment</span>
      </p>
    </section>
  );
}
