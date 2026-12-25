"use client";
import Link from "next/link";
import { X } from "lucide-react";
import type { PathProgress } from "../types/progress.types";
import { calculateProgress } from "../utils/calculateProgress";
export function LearningPathProgressDrawer({ path, onClose }: { path: PathProgress | null; onClose: () => void }) {
  if (!path) return null;
  const pct = calculateProgress(path.done, path.total);
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label={`Path details ${path.title}`} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{path.title}</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {path.tech.map((t) => <span key={t} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{t}</span>)}
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Level</dt><dd className="font-medium">{path.level}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Progress</dt><dd className="font-medium">{path.done}/{path.total} lessons ({pct}%)</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Remaining</dt><dd className="font-medium">{path.total - path.done} lessons</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Last activity</dt><dd className="font-medium">{path.last}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Current lesson</dt><dd className="text-right font-medium">{path.lesson}</dd></div>
        </dl>
        <div className="mt-4 h-2 rounded-full bg-border"><div className="h-2 rounded-full bg-primary-filled" style={{ width: `${pct}%` }} /></div>
        <Link href={path.href} className="mt-5 block rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white">Continue Learning</Link>
      </aside>
    </div>
  );
}
