"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, authApi } from "@/lib/api";

/**
 * P14 B03 integration: reviewer workload/outcomes for reviewer accounts
 * only (own data, measured turnaround, no quality leaderboard). Renders
 * nothing for learners/guests.
 */
export function ReviewerAnalyticsCard() {
  const me = useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: 60_000 });
  const isReviewer = me.data?.user.role === "reviewer" || me.data?.user.role === "admin";
  const analytics = useQuery({
    queryKey: ["review-analytics"],
    queryFn: () =>
      api<{
        pending: number;
        inProgress: number;
        completed: number;
        completedThisMonth: number;
        turnaround: { avgHours: number | null };
        workload: { myActive: number; capacity: number; available: boolean };
      }>("/api/v1/reviews/me/analytics"),
    enabled: isReviewer,
    retry: false,
  });
  if (!isReviewer || !analytics.data) return null;
  const a = analytics.data;
  const stats: [string, string][] = [
    ["Active reviews", `${a.workload.myActive}/${a.workload.capacity}`],
    ["In progress", String(a.inProgress)],
    ["Completed", String(a.completed)],
    ["Completed this month", String(a.completedThisMonth)],
    ["Avg. turnaround", a.turnaround.avgHours === null ? "—" : `${a.turnaround.avgHours}h`],
  ];
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-bold">Reviewer Activity</h2>
        <Link href="/reviews" className="text-sm font-semibold text-primary">Open Review Queue →</Link>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-surface-subtle p-3">
            <p className="text-[11px] text-muted">{k}</p>
            <p className="mt-1 font-display text-lg font-bold">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        {a.workload.available ? "Available for reviews." : "Marked unavailable for reviews."} Own workload only — no acceptance-rate leaderboard.
      </p>
    </article>
  );
}
