"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { progressApi } from "../services/progress.api";
import type { ActivityItem, DayHours } from "../types/progress.types";

export type ActivityPeriod = "Daily" | "Weekly" | "Monthly";

const TYPE_LABELS: Record<string, string> = {
  course_enrolled: "Enrolled in path",
  lesson_completed: "Lesson completed",
  quiz_attempted: "Quiz attempted",
  resource_saved: "Resource saved",
  resource_submitted: "Resource submitted",
  task_claimed: "Task claimed",
  submission_revision: "Revision submitted",
  review_decision: "Review decision",
  evidence_issued: "Evidence issued",
  feedback_responded: "Feedback response",
};

function dayLabel(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
  });
}

/**
 * Real activity series (366 days for heatmap/chart aggregation).
 * Bars are activity COUNTS — learning time is not tracked, never invented.
 */
export function useLearningActivity(tz: string, enabled: boolean) {
  const [period, setPeriod] = useState<ActivityPeriod>("Daily");
  const query = useQuery({
    queryKey: ["analytics-activity", 366, tz],
    queryFn: ({ signal }) => progressApi.activity(366, tz, signal),
    enabled,
  });
  const series = useMemo(() => query.data?.series ?? [], [query.data]);

  const bars: DayHours[] = useMemo(() => {
    if (series.length === 0) return [];
    if (period === "Daily") {
      return series.slice(-7).map((d) => ({ d: dayLabel(d.date), h: d.count }));
    }
    if (period === "Weekly") {
      const weeks: DayHours[] = [];
      for (let w = 3; w >= 0; w -= 1) {
        const slice = series.slice(series.length - (w + 1) * 7, series.length - w * 7 || undefined);
        weeks.push({
          d: `Week ${4 - w}`,
          h: slice.reduce((a, d) => a + d.count, 0),
        });
      }
      return weeks;
    }
    const months = new Map<string, number>();
    for (const d of series.slice(-182)) {
      const key = d.date.slice(0, 7);
      months.set(key, (months.get(key) ?? 0) + d.count);
    }
    return [...months.entries()].map(([key, h]) => ({
      d: new Date(`${key}-15T12:00:00`).toLocaleDateString(undefined, {
        month: "short",
      }),
      h,
    }));
  }, [series, period]);

  const last7 = series.slice(-7);
  const weekTotal = last7.reduce((a, d) => a + d.count, 0);
  const activeDaysThisWeek = last7.filter((d) => d.count > 0).length;

  // Heatmap: last 364 days as intensity levels 0–4 from real counts.
  const heat = useMemo(() => {
    const cells = series.slice(-364);
    const padded = [
      ...Array.from({ length: Math.max(0, 364 - cells.length) }, () => ({
        date: "",
        count: 0,
      })),
      ...cells,
    ];
    return padded.map((d) => ({
      date: d.date,
      count: d.count,
      level: d.count === 0 ? 0 : d.count === 1 ? 1 : d.count <= 3 ? 2 : d.count <= 5 ? 3 : 4,
    }));
  }, [series]);

  const recent: ActivityItem[] = useMemo(
    () =>
      (query.data?.recent ?? []).map((r) => ({
        id: r.id,
        t: r.title ?? TYPE_LABELS[r.type] ?? r.type,
        p: TYPE_LABELS[r.type] ?? r.type,
        when: new Date(r.occurredAt).toLocaleDateString(undefined, {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        type: r.type,
      })),
    [query.data],
  );

  return {
    period,
    setPeriod,
    bars,
    weekTotalLabel: `${weekTotal} activities`,
    dailyAverageLabel: `${(weekTotal / 7).toFixed(1)} / day`,
    goalDays: activeDaysThisWeek,
    weekDays: last7.map((d) => ({ label: dayLabel(d.date), active: d.count > 0 })),
    heat,
    recent,
    totalInRange: query.data?.totalInRange ?? 0,
    isLoading: query.isLoading,
    error: query.error,
  };
}
