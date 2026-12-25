"use client";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import type { PathProgress } from "../types/progress.types";
import { calculateProgress } from "../utils/calculateProgress";
export function LearningPathProgressCard({ path, onDetails }: { path: PathProgress; onDetails: (p: PathProgress) => void }) {
  const pct = calculateProgress(path.done, path.total);
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {path.tech.map((t) => <span key={t} className="rounded-full bg-pill px-2.5 py-1 text-[11px] font-medium text-primary-strong">{t}</span>)}
        </div>
        <button aria-label={`Path details for ${path.title}`} onClick={() => onDetails(path)} className="shrink-0 text-muted"><MoreHorizontal size={18} /></button>
      </div>
      <h3 className="mt-3 font-display font-bold">{path.title}</h3>
      <p className="text-xs text-muted">{path.level}</p>
      <div className="mt-3 flex justify-between text-sm"><span className="text-muted">{path.total} total lessons · {path.done} completed</span><b>{pct}%</b></div>
      <div className="mt-1.5 h-2 rounded-full bg-border"><div className="h-2 rounded-full bg-primary-filled" style={{ width: `${pct}%` }} /></div>
      <p className="mt-3 text-sm text-muted">Last activity: {path.last}</p>
      <p className="truncate text-sm text-muted">Current lesson: <span className="font-semibold text-ink">{path.lesson}</span></p>
      <Link href={path.href} className="mt-4 block rounded-[10px] bg-primary-filled py-2.5 text-center text-sm font-semibold text-white">Continue Learning</Link>
    </article>
  );
}
