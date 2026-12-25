import type { Submission } from "@/lib/mock/store";

interface SubmitPanelProps {
  claimed: boolean;
  claimMsg: string;
  mySubmission: Submission | undefined;
  onSubmit: () => void;
}

/**
 * P09 "Ready to Submit?" panel: submit action (enabled once claimed),
 * the claim status message and the link to the contributor's submission.
 */
export function SubmitPanel({ claimed, claimMsg, mySubmission, onSubmit }: SubmitPanelProps) {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface p-6">
      <div className="min-w-0 flex-1 sm:min-w-64">
        <h2 className="font-display font-bold">Ready to Submit?</h2>
        <p className="text-sm text-muted">{claimed ? "Task claimed — submit your pull request for review." : "Claim this task before submitting your implementation."}</p>
      </div>
      <button disabled={!claimed} onClick={onSubmit}
        className="rounded-[10px] bg-primary-filled px-5 py-3 text-sm font-semibold text-white hover:bg-primary-strong disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-muted">
        Submit Contribution
      </button>
      {claimMsg ? <p role="status" className="w-full text-sm font-medium text-primary-strong">{claimMsg}</p> : null}
      {mySubmission ? <a href={`/submissions/${mySubmission.id.toLowerCase()}`} className="text-sm font-semibold text-primary">View my submission {mySubmission.id}</a> : null}
    </section>
  );
}
