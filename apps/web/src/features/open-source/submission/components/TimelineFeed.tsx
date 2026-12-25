import Link from "next/link";
import {
  changesRequested, revision2Artifacts, revision2Summary,
} from "../data/submission.mock";
import { TimelineEvent } from "./TimelineEvent";

interface TimelineFeedProps {
  expanded: boolean;
  onToggleExpanded: () => void;
}

/** P10 submission timeline: every claim, submission, review and revision event. */
export function TimelineFeed({ expanded, onToggleExpanded }: TimelineFeedProps) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h2 className="font-display text-lg font-bold">Submission Timeline</h2>
          <p className="text-sm text-muted">Track every submission, review and revision in one place.</p>
        </div>
        <span className="text-sm text-muted">All Activity ▾</span>
        <span className="text-sm text-muted">Newest First ▾</span>
        <button onClick={onToggleExpanded} className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium">
          {expanded ? "Collapse All" : "Expand All"}
        </button>
      </div>

      <ol className="relative mt-6 space-y-7 before:absolute before:bottom-2 before:left-[6px] before:top-2 before:w-px before:bg-border">
        <TimelineEvent title="Technical review started" when="Dec 24, 2026 · 11:15 AM" who="Sarah Chen" tone="bg-primary">
          <span className="ml-2 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-bold text-warning-strong">Under Review</span>
          {expanded ? <p className="mt-1.5 text-sm text-muted">Revision 2 is being evaluated against the task requirements and previous feedback.<br />
            <button className="font-semibold text-primary">View Revision →</button></p> : null}
        </TimelineEvent>

        <TimelineEvent title="Revision 2 submitted" when="Dec 24, 2026 · 10:30 AM" who="Alex Morgan" tone="bg-accent-purple">
          {expanded ? (
            <div className="mt-2 rounded-xl border border-border bg-canvas p-4">
              <p className="text-sm">Revision: <b>v2</b> · Pull request: <b className="text-primary">PR #128</b></p>
              <p className="mt-3 text-sm font-semibold">Implementation summary</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">
                {revision2Summary.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {revision2Artifacts.map((a) => (
                  <span key={a} className="rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-muted">{a}</span>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {["View Revision", "Open Pull Request", "Compare with v1"].map((b) => (
                  <button key={b} className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold hover:border-primary">{b}</button>
                ))}
              </div>
            </div>
          ) : null}
        </TimelineEvent>

        <TimelineEvent title="Changes requested on Revision 1" when="Dec 23, 2026 · 4:45 PM" who="Sarah Chen" tone="bg-error">
          {expanded ? (
            <div className="mt-2 rounded-xl border-l-4 border-error bg-error-soft/50 p-4">
              <p className="text-sm">Review outcome: <b className="text-error-strong">Changes Requested</b> · Acceptance criteria confirmed: <b>8 of 10</b></p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {changesRequested.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <div className="mt-3 flex gap-2">
                <button className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold">View Review Feedback</button>
                <button className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold">View Revision 1</button>
              </div>
            </div>
          ) : null}
        </TimelineEvent>

        <TimelineEvent title="Technical review started" when="Dec 23, 2026 · 11:00 AM" who="Sarah Chen" tone="bg-primary">
          {expanded ? <p className="mt-1.5 text-sm text-muted">Revision 1 was assigned for technical evaluation. (v1)</p> : null}
        </TimelineEvent>

        <TimelineEvent title="Initial contribution submitted" when="Dec 22, 2026 · 6:20 PM" who="Alex Morgan" tone="bg-accent-cyan">
          {expanded ? <p className="mt-1.5 text-sm text-muted">Submitted v1 via PR #128.<br />
            <button className="font-semibold text-primary">View Revision 1</button> · <button className="font-semibold text-primary">Open Pull Request</button></p> : null}
        </TimelineEvent>

        <TimelineEvent title="Implementation started" when="Dec 22, 2026 · 10:00 AM" who="Alex Morgan" tone="bg-success">
          {expanded ? <p className="mt-1.5 text-sm text-muted">Contributor began working on task APT-104.</p> : null}
        </TimelineEvent>

        <TimelineEvent title="Task claimed" when="Dec 22, 2026 · 9:15 AM" who="Alex Morgan" tone="bg-muted">
          {expanded ? <p className="mt-1.5 text-sm text-muted">Assignment created for the reusable course progress component task.<br />
            <Link href="/tasks/apt-104" className="font-semibold text-primary">View Original Task →</Link></p> : null}
        </TimelineEvent>
      </ol>
    </section>
  );
}
