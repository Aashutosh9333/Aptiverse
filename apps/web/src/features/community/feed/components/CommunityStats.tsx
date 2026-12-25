"use client";
import { useOverview } from "../../hooks/useCommunity";
import { formatCount } from "../utils/formatDiscussionTime";
export function CommunityStats() {
  const { stats, isLoading, error } = useOverview();
  if (isLoading) return <p className="mt-2 text-sm text-muted">Loading community…</p>;
  if (error) return <p className="mt-2 text-sm text-muted">Community stats unavailable right now.</p>;
  return (
    <p className="mt-2 text-sm text-muted">
      <strong className="text-ink">{formatCount(stats.members)}</strong> members ·{" "}
      <strong className="text-ink">{formatCount(stats.discussions)}</strong> discussions ·{" "}
      <strong className="text-primary">{formatCount(stats.thisWeek)}</strong> discussions this week
    </p>
  );
}
