"use client";
import { Atom, FileCode2, Network } from "lucide-react";
import type { ActivityItem } from "../types/progress.types";
const ICONS = [Atom, FileCode2, Network];
export function RecentLearningActivity({ items, onDetails }: { items: ActivityItem[]; onDetails: (a: ActivityItem) => void }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold">Recent Learning Activity</h2>
      <ul className="mt-3 divide-y divide-border">
        {items.length === 0 ? <li className="py-3 text-sm text-muted">No activity recorded yet.</li> : null}
        {items.map((a, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <li key={a.id} className="flex items-center gap-3 py-3 text-sm">
              <span className="rounded-full bg-pill p-2 text-primary"><Icon size={16} /></span>
              <span className="flex-1"><b>{a.t}</b><span className="block text-xs text-muted">{a.p}</span></span>
              <button onClick={() => onDetails(a)} className="text-xs font-semibold text-primary">{a.when}</button>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
