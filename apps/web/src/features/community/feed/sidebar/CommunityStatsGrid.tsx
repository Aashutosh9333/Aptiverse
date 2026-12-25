"use client";
import type { MyCommunityStats } from "../../services/community.adapters";
export function CommunityStatsGrid({ stats }: { stats: MyCommunityStats }) {
  const rows = [
    { label: "Discussions", value: stats.discussions, cls: "text-ink" },
    { label: "Replies", value: stats.replies, cls: "text-ink" },
    { label: "Accepted Answers", value: stats.acceptedAnswers, cls: "text-success" },
    // B12 community reputation only — not verified skill evidence (B03).
    { label: "Community Reputation", value: stats.communityReputation, cls: "text-primary" },
  ];
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      {rows.map((s) => (
        <div key={s.label} className="rounded-xl bg-surface-subtle p-3">
          <p className="text-xs text-muted">{s.label}</p>
          <p className={`mt-1 font-display text-xl font-bold ${s.cls}`}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}
