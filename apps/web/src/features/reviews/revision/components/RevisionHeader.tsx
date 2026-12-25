import { ExternalLink } from "lucide-react";
import type { ReviewDetail } from "../types/revision.types";

interface Props {
  item: ReviewDetail;
  draftSaved: boolean;
  busy: boolean;
  onSaveDraft: () => void;
  onClaim: () => void;
  onToggleSubmit: () => void;
}

/** P11 revision hero card from real review-request data. */
export function RevisionHeader({ item, draftSaved, busy, onSaveDraft, onClaim, onToggleSubmit }: Props) {
  const prUrl = item.revision.prUrl ?? item.revision.repositoryUrl;
  return (
    <section className="mt-5 rounded-2xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="flex flex-wrap gap-1.5 text-xs">
            <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{item.submissionId}</span>
            <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{item.kind}</span>
            <span className="rounded-full bg-pill px-2.5 py-1 font-bold text-accent-purple">Revision {item.revisionN}</span>
            <span className="rounded-full bg-pill px-2.5 py-1 font-bold text-accent-cyan">● {item.status.replace(/_/g, " ")}{item.outcome ? ` · ${item.outcome.replace(/_/g, " ")}` : ""}</span>
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{item.title}</h1>
          <p className="mt-2 text-muted">Evaluate the submitted work against the {item.rubric.title} (v{item.rubric.version}), previous feedback and acceptance criteria.</p>
          <p className="mt-3 text-sm text-muted">
            Contributor: <b className="text-ink">{item.contributor.name}</b> · Reviewer: <b className="text-ink">{item.reviewerName ?? "Unassigned"}</b>
          </p>
          {item.tech.length ? (
            <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {item.tech.map((t) => (
                <span key={t} className="rounded-md bg-pill px-2 py-0.5 font-semibold text-primary-strong">{t}</span>
              ))}
            </p>
          ) : null}
          <p className="mt-3 text-sm text-muted">
            Submitted: {new Date(item.revision.createdAt).toLocaleString()} · Due: {new Date(item.dueAt).toLocaleString()}{item.overdue ? <span className="font-semibold text-error"> · overdue</span> : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {prUrl ? (
            <a href={prUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary">
              Open Submission Link <ExternalLink size={14} />
            </a>
          ) : null}
          {item.eligibility.canClaim ? (
            <button disabled={busy} onClick={onClaim} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong disabled:opacity-50">
              Claim Review
            </button>
          ) : null}
          {item.eligibility.canDecide ? (
            <>
              <button disabled={busy} onClick={onSaveDraft} className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
                {draftSaved ? "Save Draft" : "Saving…"}
              </button>
              <button onClick={onToggleSubmit} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
                Submit Review
              </button>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
