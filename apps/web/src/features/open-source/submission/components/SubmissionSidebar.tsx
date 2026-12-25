import Link from "next/link";
import {
  ArrowRight, CheckCircle2, Circle, Clock, GitPullRequest, ShieldCheck,
} from "lucide-react";
import {
  evidenceSkills, reviewChecklist, reviewerSkills, submissionDetails,
} from "../data/submission.mock";

/** P10 right rail: details, reviewer, review checklist, what's next, repository, related task, evidence. */
export function SubmissionSidebar({ submissionId }: { submissionId: string }) {
  return (
    <aside className="space-y-4 xl:sticky xl:top-24">
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Submission Details</h2>
        <dl className="mt-3 space-y-2.5 text-sm">
          {submissionDetails(submissionId).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-muted">{k}</dt>
              <dd className={`text-right font-semibold ${v === "Under Review" ? "text-warning-strong" : ""}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold">Assigned Reviewer</h2>
          <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-bold text-warning-strong">Review in progress</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-pill font-display font-bold text-primary-strong">SC</span>
          <div><b className="block">Sarah Chen</b><span className="text-sm text-muted">Technical Reviewer · Frontend Architecture</span></div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {reviewerSkills.map((s) => (
            <span key={s} className="rounded-md bg-pill px-2 py-1 text-[11px] font-semibold text-primary-strong">{s}</span>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">View Reviewer Profile</button>
          <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Ask a Question</button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold">Review Checklist</h2>
          <span className="text-xs font-semibold text-muted">8 of 10 confirmed</span>
        </div>
        <p className="mt-1 text-xs text-muted">Previous review · Revision 1</p>
        <ul className="mt-3 space-y-2.5 text-sm">
          {reviewChecklist.map(([label, done]) => (
            <li key={label} className="flex items-center gap-2.5">
              {done
                ? <CheckCircle2 size={17} className="shrink-0 text-success" />
                : <Circle size={17} className="shrink-0 text-error" />}
              <span className={done ? "" : "font-medium text-error-strong"}>{label}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Revision 2 evaluation is pending.</p>
        <button className="mt-2 flex items-center gap-1 text-sm font-semibold text-primary">
          View All Acceptance Criteria <ArrowRight size={14} />
        </button>
      </section>

      <section className="rounded-2xl border border-primary/30 bg-pill/50 p-5">
        <h2 className="flex items-center gap-2 font-display font-bold"><Clock size={18} className="text-primary" />What&apos;s Next?</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Your latest revision is under technical review. No further action is currently required.
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-success" />Revision submitted</li>
          <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-success" />Reviewer assigned</li>
          <li className="flex items-center gap-2"><Circle size={16} className="text-muted" />Awaiting review outcome</li>
        </ul>
        <button className="mt-4 w-full rounded-[10px] bg-primary-filled py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">View Current Revision</button>
        <button className="mt-2 w-full rounded-[10px] border border-border bg-surface py-2.5 text-sm font-semibold">Ask Reviewer</button>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="flex items-center gap-2 font-display font-bold"><GitPullRequest size={18} className="text-primary" />Repository</h2>
        <p className="mt-2 font-mono text-sm">aptiverse / learning-platform</p>
        <dl className="mt-2 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Pull request</dt><dd className="font-semibold text-primary">#128</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Branch</dt><dd className="break-all text-right font-mono text-xs">feat/APT-104-course-progress</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Current commit</dt><dd className="font-mono text-xs">a8f42c1 — Demo</dd></div>
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Open Repository</button>
          <button className="rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Open Pull Request</button>
        </div>
        <button className="mt-2 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Copy Reference</button>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold">Related Task</h2>
          <span className="rounded-full bg-pill px-2 py-0.5 text-[11px] font-bold text-primary-strong">APT-104</span>
        </div>
        <p className="mt-2 text-sm"><b>Implement Reusable Course Progress Component</b><br />
          <span className="text-muted">Beginner · Frontend Development · React · TypeScript</span></p>
        <Link href="/tasks/apt-104" className="mt-2 flex items-center gap-1 text-sm font-semibold text-primary">
          View Original Task <ArrowRight size={14} />
        </Link>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="flex items-center gap-2 font-display font-bold"><ShieldCheck size={18} className="text-primary" />Engineering Evidence</h2>
        <p className="mt-2 text-sm"><b>Status: Not Yet Available</b></p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          An evidence record becomes available after your contribution is accepted through the review process.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {evidenceSkills.map((s) => (
            <span key={s} className="rounded-md bg-surface-subtle px-2 py-1 text-[11px] font-medium text-muted">{s}</span>
          ))}
        </div>
        <button className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">
          Learn About Evidence <ArrowRight size={14} />
        </button>
      </section>
    </aside>
  );
}
