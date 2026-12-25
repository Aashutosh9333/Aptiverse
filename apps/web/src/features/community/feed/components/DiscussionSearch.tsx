"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
export function DiscussionSearch() {
  const { query, set } = useFeedStore();
  return (
    <input value={query} onChange={(e) => set({ query: e.target.value })} type="search"
      placeholder="Search discussions…" aria-label="Search discussions"
      className="w-full rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary" />
  );
}
