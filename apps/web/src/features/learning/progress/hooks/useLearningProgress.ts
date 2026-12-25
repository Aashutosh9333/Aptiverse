"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { progressApi } from "../services/progress.api";
import type { ProgressTab } from "../types/progress.types";

export const RANGE_DAYS: Record<string, number> = {
  "Last 7 Days": 7,
  "Last 30 Days": 30,
  "Last 90 Days": 90,
  "Last 12 Months": 365,
};

/**
 * Page-level state + real analytics queries. No sample fallback: guests get
 * a sign-in state, signed-in failures surface as errors with retry.
 */
export function useLearningProgress() {
  const [tab, setTab] = useState<ProgressTab>("Overview");
  const [range, setRange] = useState("Last 30 Days");
  const [msg, setMsg] = useState("");
  const days = RANGE_DAYS[range] ?? 30;
  const tz = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    [],
  );

  const me = useQuery({
    queryKey: ["me"],
    queryFn: authApi.me,
    retry: false,
    staleTime: 60_000,
  });
  const signedIn = Boolean(me.data?.user);
  const authChecked = !me.isLoading;

  const overview = useQuery({
    queryKey: ["analytics-overview", days, tz],
    queryFn: ({ signal }) => progressApi.overview(days, tz, signal),
    enabled: signedIn,
  });
  const courses = useQuery({
    queryKey: ["analytics-courses"],
    queryFn: ({ signal }) => progressApi.courses(signal),
    enabled: signedIn,
  });
  const achievements = useQuery({
    queryKey: ["analytics-achievements"],
    queryFn: ({ signal }) => progressApi.achievements(signal),
    enabled: signedIn,
  });

  return {
    tab,
    setTab,
    range,
    setRange,
    days,
    tz,
    msg,
    setMsg,
    signedIn,
    authChecked,
    overview: overview.data,
    courses: courses.data?.items ?? [],
    achievements: achievements.data?.items ?? [],
    isLoading: signedIn && (overview.isLoading || courses.isLoading),
    error: overview.error ?? courses.error ?? achievements.error,
    refetch: () => {
      void overview.refetch();
      void courses.refetch();
      void achievements.refetch();
    },
  };
}
