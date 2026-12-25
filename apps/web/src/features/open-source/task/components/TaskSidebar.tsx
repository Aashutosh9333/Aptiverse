import Link from "next/link";
import { ArrowRight, Bookmark, ExternalLink, ShieldCheck } from "lucide-react";
import { helpfulResources, repositoryActions, requiredSkills } from "../data/task.mock";
import type { DetailRow } from "../types/task.types";

interface TaskSidebarProps {
  taskId: string;
  claimed: boolean;
  saved: boolean;
  onClaim: () => void;
  onToggleSaved: () => void;
}

/** P09 right rail: task details, claim/save actions, repository, maintainer, skills, resources, evidence. */
export function TaskSidebar({ taskId, claimed, saved, onClaim, onToggleSaved }: TaskSidebarProps) {
  const details: DetailRow[] = [
    ["Task ID", taskId], ["Status", claimed ? "Claimed by you" : "Available"],
    ["Difficulty", "Beginner"], ["Type", "Feature"], ["Estimated effort", "2–3 hours"],
    ["Source", "Aptiverse-managed"], ["Priority", "Normal"],
    ["Created", "Dec 20, 2026"], ["Updated", "Dec 23, 2026"],
    ["Assignment", claimed ? "Alex Morgan (sample)" : "Unassigned"],
  ];
  return (
    <aside className="space-y-4 xl:sticky xl:top-24">
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Task Details</h2>
        <dl className="mt-3 space-y-2.5 text-sm">
          {details.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Start Contributing</h2>
        <p className="mt-1 text-sm text-muted">Claim this task to lock it to your profile and unlock submission.</p>
        <button onClick={onClaim} disabled={claimed}
          className="mt-4 w-full rounded-[10px] bg-primary-filled py-3 text-sm font-semibold text-white hover:bg-primary-strong disabled:bg-success">
          {claimed ? "Task Claimed ✓" : "Claim Task"}
        </button>
        <button onClick={onToggleSaved}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">
          <Bookmark size={15} className={saved ? "fill-primary text-primary" : ""} />{saved ? "Saved" : "Save for Later"}
        </button>
        <p className="mt-3 text-xs leading-relaxed text-muted">Claiming is transactional — one active claim per beginner task, 48-hour window. Merge is never promised.</p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Repository</h2>
        <p className="mt-2 font-mono text-sm">aptiverse / learning-platform</p>
        <p className="mt-1 text-sm text-muted">Default branch: <code className="font-mono">main</code></p>
        <p className="mt-1 text-sm text-muted">Suggested working branch:<br /><code className="font-mono text-primary-strong">feat/APT-104-course-progress</code></p>
        <div className="mt-4 space-y-2">
          {repositoryActions.map((b) => (
            <button key={b} className="flex w-full items-center justify-between rounded-[10px] border border-border px-3.5 py-2.5 text-sm font-semibold hover:border-primary">
              {b}<ExternalLink size={14} className="text-muted" />
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Task Maintainer</h2>
        <p className="mt-2 text-sm"><b>Aptiverse Engineering Team</b><br /><span className="text-muted">Priya Maintainer</span></p>
        <button className="mt-3 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Ask a Question</button>
        <button className="mt-2 text-sm font-semibold text-primary">View Contributor Guidelines</button>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Required Skills</h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {requiredSkills.map((s) => (
            <span key={s} className="rounded-md bg-pill px-2 py-1 text-[11px] font-semibold text-primary-strong">{s}</span>
          ))}
        </div>
        <button className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">Review learning topics <ArrowRight size={14} /></button>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display font-bold">Helpful Resources</h2>
        <ul className="mt-3 space-y-2.5 text-sm">
          {helpfulResources.map((r) => (
            <li key={r} className="flex items-center justify-between gap-2">
              <span className="font-medium">{r}</span><ExternalLink size={14} className="shrink-0 text-muted" />
            </li>
          ))}
        </ul>
        <Link href="/library" className="mt-3 block text-sm font-semibold text-primary">View All Resources →</Link>
      </section>

      <section className="rounded-2xl border border-primary/30 bg-pill/50 p-5">
        <h2 className="flex items-center gap-2 font-display font-bold"><ShieldCheck size={18} className="text-primary" />Build Engineering Evidence</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Completing this task creates verified evidence for your Frontend Architecture and Accessibility skill profiles.
        </p>
        <button className="mt-2 text-sm font-semibold text-primary">Learn About Evidence →</button>
      </section>
    </aside>
  );
}
