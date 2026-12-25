import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { taskTechTags } from "../data/task.mock";

interface TaskHeaderProps {
  taskId: string;
  claimed: boolean;
  onClaim: () => void;
}

/** P09 breadcrumb row, task title/meta block and the primary claim action. */
export function TaskHeader({ taskId, claimed, onClaim }: TaskHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link href="/open-source" className="flex items-center gap-1.5 font-semibold text-muted hover:text-ink">
          <ArrowLeft size={16} />Back to Open Source Board
        </Link>
        <span className="text-muted">Aptiverse Task · {taskId} · Feature · <span className="font-semibold text-success-strong">Available</span> · Updated Dec 23, 2026</span>
        <div className="ml-auto flex gap-2">
          <button className="flex items-center gap-1 rounded-[10px] border border-border bg-surface px-3 py-2 font-medium"><ArrowLeft size={14} />Previous Task</button>
          <button className="flex items-center gap-1 rounded-[10px] border border-border bg-surface px-3 py-2 font-medium">Next Task<ArrowRight size={14} /></button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight">Implement Reusable Course Progress Component</h1>
          <p className="mt-2 text-muted">Build an accessible, responsive and reusable React progress component for the Aptiverse learning platform.</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-muted">aptiverse / learning-platform</span>
            {taskTechTags.map((t) => (
              <span key={t} className="rounded-md bg-pill px-2 py-0.5 font-semibold text-primary-strong">{t}</span>
            ))}
          </p>
          <p className="mt-2 text-sm text-muted">
            Difficulty: <b className="text-success-strong">Beginner</b> · Estimated effort: <b className="text-ink">2–3 hours</b> · Category: Frontend Development<br />
            Task type: Feature · Contribution source: Aptiverse-managed
          </p>
        </div>
        <button onClick={onClaim} disabled={claimed}
          className="rounded-[10px] bg-primary-filled px-5 py-3 text-sm font-semibold text-white hover:bg-primary-strong disabled:bg-success">
          {claimed ? "Task Claimed ✓" : "Claim Task"}
        </button>
      </div>
    </>
  );
}
