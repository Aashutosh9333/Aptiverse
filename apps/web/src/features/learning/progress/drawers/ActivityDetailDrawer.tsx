"use client";
import Link from "next/link";
import { X } from "lucide-react";
import type { ActivityItem } from "../types/progress.types";
export function ActivityDetailDrawer({ activity, onClose }: { activity: ActivityItem | null; onClose: () => void }) {
  if (!activity) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label={`Activity details ${activity.t}`} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{activity.t}</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted">Activity</dt><dd className="text-right font-medium">{activity.p}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">When</dt><dd className="font-medium">{activity.when}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Status</dt><dd className="font-medium text-success-strong">Recorded by the server</dd></div>
        </dl>
        <Link href="/learn" className="mt-5 block rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white">Open Learning</Link>
      </aside>
    </div>
  );
}
