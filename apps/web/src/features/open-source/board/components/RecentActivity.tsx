"use client";
import { ArrowRight } from "lucide-react";
import { recentActivity } from "../data/board.data";

export function RecentActivity({ onViewContributions }: { onViewContributions: () => void }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Your Recent Activity</h2>
      <ul className="mt-4 space-y-4">
        {recentActivity.map(({ when, what }) => (
          <li key={what} className="flex gap-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
            <span><span className="block text-xs text-muted">{when}</span><b className="text-sm font-medium">{what}</b></span>
          </li>
        ))}
      </ul>
      <button onClick={onViewContributions} className="mt-4 flex items-center gap-1 text-sm font-semibold text-primary">
        View My Contributions <ArrowRight size={15} />
      </button>
    </section>
  );
}
