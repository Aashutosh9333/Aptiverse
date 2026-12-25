"use client";
import Link from "next/link";
import { useState } from "react";
import { useMockStore, USERS } from "@/lib/mock/store";
import { SubmitDrawer } from "./SubmitDrawer";

// Live mock-state panel: shows the real demo journey data created by the
// user (claim → submit → review → evidence), separate from sample content.
export function LiveSubmission({ submissionId }: { submissionId: string }) {
  const store = useMockStore();
  const [resubmit, setResubmit] = useState(false);
  const [response, setResponse] = useState("");
  const sub = store.submissions.find((x) => x.id.toLowerCase() === submissionId.toLowerCase())
    ?? store.submissions[store.submissions.length - 1];
  if (!sub) return (
    <section className="mb-6 rounded-2xl border border-dashed border-border bg-surface p-6">
      <h2 className="font-display font-bold">Your demo submission</h2>
      <p className="mt-1 text-sm text-muted">No live demo submission yet. Claim a task and submit to create one — sample timeline below is illustrative.</p>
      <Link href="/tasks/apt-104" className="mt-3 inline-block rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Go to task APT-104</Link>
    </section>
  );
  const ev = store.evidence.find((e) => e.submissionId === sub.id);
  return (
    <section className="mb-6 rounded-2xl border border-primary/40 bg-surface p-6" aria-label="Live demo submission">
      <p className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-pill px-2.5 py-1 font-bold text-primary-strong">Live demo state</span>
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{sub.id}</span>
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{sub.taskId}</span>
        <span className="rounded-full bg-pill px-2.5 py-1 font-bold text-accent-purple">Status: {sub.status}</span>
      </p>
      <h2 className="mt-3 font-display text-lg font-bold">Your submission timeline</h2>
      <ol className="mt-3 space-y-2 text-sm">
        <li>✓ Claimed by {USERS.find((u) => u.id === sub.contributorId)?.name}</li>
        {sub.revisions.map((r) => (
          <li key={r.n}>✓ Revision {r.n} submitted {r.submittedAt} — {r.summary} (<a className="font-semibold text-primary" href={r.prUrl} target="_blank" rel="noreferrer">PR</a>, self-assessment {r.acSelf}/10{r.artifacts ? `, artifacts: ${r.artifacts}` : ""})</li>
        ))}
        {sub.feedback.map((f) => (
          <li key={f.id}>Reviewer feedback ({f.category}): {f.text}{f.response ? ` — Your response: ${f.response}` : ""}</li>
        ))}
        {sub.status === "accepted" && ev ? <li>✓ Accepted — evidence <Link className="font-semibold text-primary" href={`/evidence/${ev.id.toLowerCase()}`}>{ev.id}</Link> issued</li> : null}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        {sub.status === "changes-requested" ? (
          <button onClick={() => setResubmit(true)} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Submit revised implementation</button>
        ) : null}
        {(sub.status === "submitted" || sub.status === "under-review") ? (
          <Link href={`/reviews/${sub.id.toLowerCase()}`} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Open reviewer workspace</Link>
        ) : null}
      </div>
      {sub.feedback.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Respond to latest feedback…" aria-label="Respond to feedback" className="min-w-0 flex-1 rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
          <button onClick={() => { const f = sub.feedback[sub.feedback.length - 1]; if (response.trim()) { store.respondFeedback(sub.id, f.id, response.trim()); setResponse(""); } }} className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">Send response</button>
        </div>
      ) : null}
      {resubmit ? <SubmitDrawer submissionId={sub.id} onClose={() => setResubmit(false)} /> : null}
    </section>
  );
}

export function LiveEvidence({ evidenceId }: { evidenceId: string }) {
  const store = useMockStore();
  const ev = store.evidence.find((e) => e.id.toLowerCase() === evidenceId.toLowerCase())
    ?? store.evidence[store.evidence.length - 1];
  if (!ev) return (
    <section className="mb-6 rounded-2xl border border-dashed border-border bg-surface p-6">
      <h2 className="font-display font-bold">Generated evidence</h2>
      <p className="mt-1 text-sm text-muted">No evidence generated yet in demo state. Evidence is issued only after a reviewer accepts a contribution — sample record below is illustrative.</p>
    </section>
  );
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(ev, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `${ev.id}.json`; a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <section className="mb-6 rounded-2xl border border-success/50 bg-surface p-6" aria-label="Generated evidence">
      <p className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-success-soft px-2.5 py-1 font-bold text-success-strong">Generated from acceptance</span>
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{ev.id}</span>
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-bold">{ev.taskId} · Revision {ev.revision}</span>
      </p>
      <h2 className="mt-3 font-display text-lg font-bold">Your evidence record</h2>
      <p className="mt-1 text-sm text-muted">
        Submission {ev.submissionId} · Reviewer {ev.reviewer} · Criteria {ev.criteriaPassed}/10 · Issued {ev.issuedAt} ·
        Visibility <b className="text-ink">{ev.visibility}</b>{ev.shareRevoked ? " (share link revoked)" : ""} · Portfolio {ev.inPortfolio ? "added" : "not added"}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(["Private", "Shared", "Public"] as const).map((v) => (
          <button key={v} onClick={() => store.setVisibility(ev.id, v)} className={`rounded-[10px] border px-4 py-2.5 text-sm font-semibold ${ev.visibility === v ? "border-primary bg-pill/60" : "border-border"}`}>{v}</button>
        ))}
        <button onClick={() => store.revokeShare(ev.id)} className="rounded-[10px] border border-error/40 px-4 py-2.5 text-sm font-semibold text-error-strong">Revoke share link</button>
        <button onClick={() => store.togglePortfolio(ev.id)} className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">{ev.inPortfolio ? "Remove from portfolio" : "Add to portfolio"}</button>
        <button onClick={exportJson} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Export evidence JSON</button>
      </div>
      <p className="mt-3 text-xs text-muted">Local simulation only — no public link is published.</p>
    </section>
  );
}
