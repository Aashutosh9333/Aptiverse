"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { currentUser, useMockStore } from "@/lib/mock/store";
import type { ReviewDecision } from "../types/revision.types";

/**
 * Labelled demo-mode P11 (no API session): the local prototype journey
 * (claim → submit → review → evidence) stays usable, clearly marked as
 * demo data. Signed-in reviewers always get the real B03 workspace;
 * demo decisions never touch the backend or issue real evidence.
 */
export function DemoRevisionReview({ revisionId }: { revisionId: string }) {
  const store = useMockStore();
  const me = currentUser(store);
  const liveSub =
    store.submissions.find((x) => x.id.toLowerCase() === revisionId.toLowerCase()) ??
    store.submissions[store.submissions.length - 1];
  const [criteria, setCriteria] = useState<boolean[]>(
    liveSub && liveSub.criteria.some(Boolean)
      ? liveSub.criteria
      : [true, true, true, true, false, false, true, false, true, false],
  );
  const [feedbackText, setFeedbackText] = useState("");
  const [decisionMsg, setDecisionMsg] = useState("");
  const passed = criteria.filter(Boolean).length;

  const decide = (d: ReviewDecision) => {
    if (!liveSub) {
      setDecisionMsg("No live demo submission to review. Contributor must claim and submit first.");
      return;
    }
    const r = store.reviewDecision(liveSub.id, d, criteria, feedbackText);
    setDecisionMsg(
      r.ok
        ? d === "accepted"
          ? `Accepted. Evidence ${r.evidenceId} generated — open /evidence/${(r.evidenceId ?? "").toLowerCase()}`
          : `Decision saved: ${d}. Contributor timeline updated.`
        : (r.reason ?? "Decision blocked."),
    );
  };

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <section className="rounded-2xl border border-warning/50 bg-warning-soft/40 p-5" role="status">
        <h1 className="font-display text-2xl font-bold">Review Workspace — Demo Mode</h1>
        <p className="mt-1 text-sm text-muted">
          You are not signed in, so this is the labelled local demo workflow
          (sample data on this device only). Sign in with a reviewer account
          for the live review queue and real decisions.
        </p>
        <Link href="/reviews" className="mt-3 inline-block rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">
          Back to Review Queue
        </Link>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Technical Review Decision (demo)</h2>
        <p className="mt-1 text-sm text-muted">
          Reviewing as <b className="text-ink">{me.name}</b> (demo {me.role})
          {liveSub ? <> · demo submission <b className="text-ink">{liveSub.id}</b> status {liveSub.status}</> : " · no demo submission yet"}
          {" "}· {passed}/10 criteria passed
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {criteria.map((done, i) => (
            <button
              key={i}
              onClick={() => setCriteria((prev) => prev.map((v, j) => (j === i ? !v : v)))}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                done ? "border-success/40 bg-success-soft/60 text-success-strong" : "border-border text-muted hover:border-primary"}`}
            >
              {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
              AC-{String(i + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
        <label className="mt-4 block text-sm font-semibold">
          Review feedback (required for changes/reject)
          <textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            rows={2}
            placeholder="Actionable technical feedback…"
            className="mt-1.5 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 font-normal outline-none focus:border-primary"
          />
        </label>
        {decisionMsg ? (
          <p role="status" className="mt-3 rounded-xl bg-pill/60 px-4 py-3 text-sm font-semibold text-primary-strong">{decisionMsg}</p>
        ) : null}
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <button onClick={() => decide("accepted")} className="rounded-2xl border border-success/50 bg-success-soft/50 p-5 text-left">
            <b className="font-display text-success-strong">Accept Contribution</b>
            <span className="mt-1 block text-sm text-muted">Demo: all criteria must pass; demo evidence is generated locally.</span>
          </button>
          <button onClick={() => decide("changes-requested")} className="rounded-2xl border border-warning/50 bg-warning-soft/50 p-5 text-left">
            <b className="font-display text-warning-strong">Request Changes</b>
            <span className="mt-1 block text-sm text-muted">Demo: requires actionable feedback.</span>
          </button>
          <button onClick={() => decide("rejected")} className="rounded-2xl border border-error/40 bg-error-soft/50 p-5 text-left">
            <b className="font-display text-error-strong">Reject Contribution</b>
            <span className="mt-1 block text-sm text-muted">Demo: requires a formal explanation.</span>
          </button>
        </div>
      </section>
    </div>
  );
}
