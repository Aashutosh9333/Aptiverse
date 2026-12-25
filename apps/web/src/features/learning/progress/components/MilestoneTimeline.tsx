"use client";
import type { MilestoneItem } from "../types/progress.types";
export function MilestoneTimeline({ items }: { items: MilestoneItem[] }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold">Recent Milestones</h2>
      <ul className="mt-4 space-y-4">
        {items.length === 0 ? <li className="text-sm text-muted">No milestones yet — complete a lesson or claim a task to earn your first.</li> : null}
        {items.map((m) => (
          <li key={m.t} className="flex gap-3 text-sm">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-filled" aria-hidden="true" />
            <span><b>{m.t}</b><span className="block text-xs text-muted">{m.when}</span></span>
          </li>
        ))}
      </ul>
    </article>
  );
}
