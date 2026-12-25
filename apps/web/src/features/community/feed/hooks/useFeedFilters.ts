"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
export function useFeedFilters() {
  const s = useFeedStore();
  const activeCount = (s.typeFilter !== "all" ? 1 : 0) + (s.topicFilter !== "all" ? 1 : 0)
    + (s.tagFilter ? 1 : 0)
    + (s.advanced.status !== "all" ? 1 : 0) + (s.advanced.minReplies > 0 ? 1 : 0)
    + (s.advanced.pinnedOnly ? 1 : 0) + (s.advanced.timeRange !== "all" ? 1 : 0);
  return { ...s, activeCount };
}
