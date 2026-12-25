import Link from "next/link";
import type { ReviewDecision, ReviewDetail } from "../types/revision.types";

interface Props {
  item: ReviewDetail;
  passed: number;
  requiredTotal: number;
  blockingOpen: number;
  canAccept: boolean;
  feedbackText: string;
  decisionMsg: string;
  busy: boolean;
  onFeedbackTextChange: (text: string) => void;
  onDecide: (decision: ReviewDecision) => void;
  onClaim: () => void;
}

/**
 * P11 Technical Review Decision. Eligibility is enforced by the backend
 * (reviewer-only, assigned reviewer, no self-review, all required criteria
 * to accept, feedback for changes/reject, exactly-once evidence).
 */
export function DecisionPanel({
  item, passed, requiredTotal, blockingOpen, canAccept,
  feedbackText, decisionMsg, busy, onFeedbackTextChange, onDecide, onClaim,
}: Props) {
  const decided = item.status === "DECIDED";
  const editable = item.eligibility.canDecide && !decided;
  return (
    <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
      <h2 className="font-display text-lg font-bold">Technical Review Decision</h2>
      <p className="mt-1 text-sm text-muted">
        {item.submissionId} · Revision {item.revisionN} · {item.status.replace(/_/g, " ")}
        {item.outcome ? ` · ${item.outcome.replace(/_/g, " ")}` : ""}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-canvas p-4">
          <p className="text-sm text-muted">Required criteria passed</p>
          <p className="mt-1 font-display text-2xl font-bold">{passed}/{requiredTotal}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
            <div className="h-full rounded-full bg-primary-filled transition-all" style={{ width: `${requiredTotal ? (passed / requiredTotal) * 100 : 0}%` }} />
          </div>
        </div>
        <div className="rounded-xl bg-canvas p-4">
          <p className="text-sm text-muted">Open previous feedback</p>
          <p className="mt-1 font-display text-2xl font-bold">{blockingOpen}</p>
          <p className="mt-1 text-xs text-muted">{blockingOpen ? "Earlier feedback remains unresolved" : "All previous feedback resolved"}</p>
        </div>
        <div className="rounded-xl bg-canvas p-4">
          <p className="text-sm text-muted">Required score</p>
          <p className="mt-1 font-display text-2xl font-bold">{item.score.totalScore}/100</p>
          <p className="mt-1 text-xs text-muted">Threshold {item.rubric.passThreshold} · rubric v{item.rubric.version}</p>
        </div>
      </div>

      {decided ? (
        <div className="mt-4 rounded-xl bg-pill/60 px-4 py-3 text-sm font-semibold text-primary-strong" role="status">
          Decision recorded: {item.outcome?.replace(/_/g, " ")}
          {item.decision ? ` · score ${item.decision.totalScore}/100 · ${new Date(item.decision.decidedAt).toLocaleString()}` : ""}
          {item.evidenceId ? (
            <> · <Link className="underline" href={`/evidence/${item.evidenceId.toLowerCase()}`}>Evidence {item.evidenceId}</Link></>
          ) : null}
          <span className="block font-normal">Finalized reviews are immutable. A new revision opens a new review cycle.</span>
        </div>
      ) : item.eligibility.isContributor ? (
        <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-sm text-muted" role="status">
          This is your submission — you cannot review your own work. Published
          feedback and the decision will appear here and on your timeline.
        </p>
      ) : item.eligibility.canClaim ? (
        <div className="mt-4 rounded-xl bg-canvas px-4 py-3 text-sm text-muted">
          This review is unassigned. Claim it to start a private draft.
          <button disabled={busy} onClick={onClaim} className="ml-3 rounded-[10px] bg-primary-filled px-4 py-2 font-semibold text-white disabled:opacity-50">
            Claim Review
          </button>
        </div>
      ) : !editable ? (
        <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-sm text-muted" role="status">
          Assigned to {item.reviewerName ?? "another reviewer"} — only the assigned reviewer can decide.
        </p>
      ) : null}

      {editable ? (
        <>
          <label className="mt-3 block text-sm font-semibold">Review feedback (required for changes/reject)
            <textarea value={feedbackText} onChange={(e) => onFeedbackTextChange(e.target.value)} rows={2} placeholder="Actionable technical feedback…" className="mt-1.5 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 font-normal outline-none focus:border-primary" />
          </label>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <button disabled={busy || !canAccept} onClick={() => onDecide("accepted")}
              className="rounded-2xl border border-success/50 bg-success-soft/50 p-5 text-left disabled:cursor-not-allowed disabled:opacity-50">
              <b className="font-display text-success-strong">Accept</b>
              <span className="mt-1 block text-sm text-muted">
                {canAccept ? "All required criteria passed — evidence will be generated once." : "Complete all required criteria before accepting."}
              </span>
            </button>
            <button disabled={busy} onClick={() => onDecide("changes-requested")}
              className="rounded-2xl border border-warning/50 bg-warning-soft/50 p-5 text-left hover:border-warning disabled:opacity-50">
              <b className="font-display text-warning-strong">Request Changes</b>
              <span className="mt-1 block text-sm text-muted">Requires actionable feedback; contributor submits a new revision.</span>
            </button>
            <button disabled={busy} onClick={() => onDecide("rejected")}
              className="rounded-2xl border border-error/40 bg-error-soft/50 p-5 text-left hover:border-error disabled:opacity-50">
              <b className="font-display text-error-strong">Reject</b>
              <span className="mt-1 block text-sm text-muted">Requires a formal reason; history is preserved.</span>
            </button>
          </div>
        </>
      ) : null}
      {decisionMsg ? <p role="status" className="mt-3 rounded-xl bg-pill/60 px-4 py-3 text-sm font-semibold text-primary-strong">{decisionMsg}</p> : null}
      <p className="mt-3 text-xs text-muted">
        Review eligibility is validated by the backend — reviewer role, assignment,
        self-review prevention, rubric version and exactly-once evidence.
      </p>
    </section>
  );
}
