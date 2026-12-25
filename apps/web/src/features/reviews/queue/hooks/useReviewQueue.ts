"use client";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ApiError, authApi } from "@/lib/api";
import { reviewQueueApi, toReviewRow } from "../services/reviewQueue.api";

/**
 * Real P17 server state (TanStack Query): session, queue list for the
 * active tab/filters, and summary counts/workload. Guests and
 * non-reviewers surface as labelled states — never sample rows.
 */
export function useReviewQueue(
  scope: "queue" | "assigned" | "completed",
  params: URLSearchParams,
) {
  const me = useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: 60_000 });
  const signedIn = Boolean(me.data?.user);
  const isReviewer =
    me.data?.user.role === "reviewer" || me.data?.user.role === "admin";

  const list = useQuery({
    queryKey: ["review-queue", scope, params.toString()],
    queryFn: () => reviewQueueApi.list(scope, params),
    enabled: signedIn && isReviewer,
    placeholderData: (prev) => prev,
  });
  const summary = useQuery({
    queryKey: ["review-queue-summary"],
    queryFn: reviewQueueApi.summary,
    enabled: signedIn && isReviewer,
  });

  const rows = useMemo(
    () => (list.data?.items ?? []).map(toReviewRow),
    [list.data],
  );
  const permissionError =
    list.error instanceof ApiError && list.error.status === 403
      ? list.error
      : summary.error instanceof ApiError && summary.error.status === 403
        ? summary.error
        : null;

  return {
    me: me.data?.user ?? null,
    signedIn,
    isReviewer,
    meLoading: me.isLoading,
    rows,
    meta: list.data?.meta ?? null,
    summary: summary.data ?? null,
    isLoading: list.isLoading || summary.isLoading,
    isFetching: list.isFetching,
    error: permissionError ?? list.error ?? summary.error,
    refetch: () => {
      void list.refetch();
      void summary.refetch();
    },
  };
}
