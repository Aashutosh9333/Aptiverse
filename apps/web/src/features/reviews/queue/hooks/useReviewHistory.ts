"use client";
import { useQuery } from "@tanstack/react-query";
import { reviewQueueApi, toActivityItem } from "../services/reviewQueue.api";

/** Real reviewer analytics + recent activity (own data only, no invented
 * quality score or acceptance-rate leaderboard). */
export function useReviewHistory(enabled: boolean) {
  const analytics = useQuery({
    queryKey: ["review-analytics"],
    queryFn: reviewQueueApi.analytics,
    enabled,
  });
  const activity = useQuery({
    queryKey: ["review-activity"],
    queryFn: reviewQueueApi.activity,
    enabled,
  });
  const a = analytics.data;
  return {
    activity: (activity.data?.items ?? []).map(toActivityItem),
    performance: {
      completedThisMonth: a?.completedThisMonth ?? 0,
      avgReviewTime:
        a?.turnaround.avgHours === null || a?.turnaround.avgHours === undefined
          ? "—"
          : `${a.turnaround.avgHours} hours`,
      returnedForRevision: a?.outcomes.CHANGES_REQUESTED ?? 0,
      weekly: a?.last7Days ?? [],
    },
    analytics: a ?? null,
    isLoading: analytics.isLoading || activity.isLoading,
  };
}
