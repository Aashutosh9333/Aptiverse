"use client";
import { ShieldCheck } from "lucide-react";
import type { ReviewDetail } from "../types/revision.types";

interface Props {
  item: ReviewDetail;
  tab: string;
  draftFeedbackText: string;
  onDraftFeedbackTextChange: (text: string) => void;
  onAddDraftFeedback: () => void;
  onResolveFeedback: (id: string, resolved: boolean) => void;
  busy: boolean;
}

/**
 * P11 center column: revision summary/artifacts, published + draft
 * feedback, revision comparison and audit history by tab. No repository
 * contents are fetched — the reviewer inspects links manually.
 */
export function DiffPanel({
  item, tab, draftFeedbackText, onDraftFeedbackTextChange,
  onAddDraftFeedback, onResolveFeedback, busy,
}: Props) {
  const previous = item.revisions.filter((r) => r.n < item.revisionN).at(-1);
  const published = item.feedback.filter((f) => f.visibility === "published");
  const draft = item.feedback.filter((f) => f.visibility === "draft");
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="border-b border-border px-5 py-3.5">
        <p className="truncate font-mono text-sm font-medium">
          {item.submissionId} · revision {item.revisionN} · {item.domain}
        </p>
        <p className="mt-1 text-xs text-muted">
          Rubric v{item.rubric.version} · threshold {item.rubric.passThreshold}/100 · score {item.score.totalScore}/100
        </p>
      </div>

      {tab.startsWith("Review History") ? (
        <div className="p-5">
          <h3 className="font-display font-bold">Review History</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {item.history.map((h) => (
              <li key={h.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-canvas px-3.5 py-3">
                <span><b>{h.type.replace(/_/g, " ")}</b>{h.actorName ? <span className="text-muted"> · {h.actorName}</span> : null}</span>
                <span className="text-xs text-muted">{new Date(h.createdAt).toLocaleString()}</span>
              </li>
            ))}
            {item.history.length === 0 ? <li className="text-muted">No review activity yet.</li> : null}
          </ul>
        </div>
      ) : tab.startsWith("Revisions") ? (
        <div className="space-y-4 p-5">
          <h3 className="font-display font-bold">Revision Comparison</h3>
          {item.revisions.map((r) => (
            <article key={r.id} className={`rounded-2xl border p-4 ${r.n === item.revisionN ? "border-primary/50 bg-pill/40" : "border-border bg-canvas"}`}>
              <p className="text-sm font-bold">Revision {r.n}{r.n === item.revisionN ? " · under review" : ""} <span className="font-normal text-muted">· {new Date(r.createdAt).toLocaleString()}</span></p>
              <p className="mt-1 text-sm text-muted">{r.summary}</p>
              {r.artifacts ? <p className="mt-1 text-sm text-muted">Artifacts: {r.artifacts}</p> : null}
            </article>
          ))}
          {previous ? (
            <p className="text-sm text-muted">
              Comparing revision {previous.n} → {item.revisionN}: summary and artifact links above are the
              immutable submitted values for each cycle.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-5 p-5">
          <div>
            <h3 className="font-display font-bold">Contributor Summary</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{item.revision.summary}</p>
            {item.revision.artifacts ? (
              <p className="mt-2 text-sm text-muted"><b className="text-ink">Artifacts:</b> {item.revision.artifacts}</p>
            ) : null}
          </div>

          <div>
            <h3 className="flex items-center gap-2 font-display font-bold">
              <ShieldCheck size={18} className="text-primary" />Published Feedback
            </h3>
            {published.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No published feedback yet. Draft feedback stays private until a decision.</p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-sm">
                {published.map((f) => (
                  <li key={f.id} className="rounded-2xl border border-border bg-canvas p-4">
                    <p className="flex flex-wrap items-center gap-2">
                      <b>{f.authorName}</b>
                      <span className="rounded-full bg-pill px-2 py-0.5 text-[11px] font-bold text-primary-strong">{f.category}</span>
                      <span className="text-xs text-muted">revision {f.revisionN ?? "—"}</span>
                      <span className={`ml-auto text-xs font-bold ${f.resolved ? "text-success-strong" : "text-warning-strong"}`}>
                        {f.resolved ? "Resolved" : "Open"}
                      </span>
                    </p>
                    <p className="mt-2 leading-relaxed">{f.text}</p>
                    {f.response ? (
                      <p className="mt-2 text-muted"><b className="text-ink">Contributor response:</b> {f.response}</p>
                    ) : null}
                    {item.eligibility.isReviewer && !item.eligibility.isContributor ? (
                      <button
                        disabled={busy}
                        onClick={() => onResolveFeedback(f.id, !f.resolved)}
                        className="mt-2 text-sm font-semibold text-primary disabled:opacity-50"
                      >
                        {f.resolved ? "Reopen" : "Confirm Resolution"}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {item.eligibility.canDecide ? (
            <div className="rounded-2xl border border-border bg-canvas p-4">
              <h3 className="font-display font-bold">Draft Feedback <span className="text-xs font-medium text-muted">(private until decision)</span></h3>
              {draft.length ? (
                <ul className="mt-2 space-y-2 text-sm">
                  {draft.map((f) => (
                    <li key={f.id} className="rounded-xl bg-surface px-3.5 py-3">
                      <b>{f.category}</b> <span className="text-muted">· {f.text}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3 flex gap-2">
                <input
                  value={draftFeedbackText}
                  onChange={(e) => onDraftFeedbackTextChange(e.target.value)}
                  placeholder="Add draft feedback…"
                  aria-label="Draft feedback"
                  className="min-w-0 flex-1 rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-primary"
                />
                <button
                  disabled={busy || !draftFeedbackText.trim()}
                  onClick={onAddDraftFeedback}
                  className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Add
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
