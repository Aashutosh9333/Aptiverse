"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import type { FeedSort } from "../types/discussion.types";
import { SORT_TO_TAB } from "../utils/resolveFeedRanking";
import { inputCls } from "./feed-ui";
export function FeedSortControl() {
  const { sort, set } = useFeedStore();
  return (
    <select aria-label="Sort discussions" value={sort}
      onChange={(e) => {
        const next = e.target.value as FeedSort;
        set({ sort: next, tab: SORT_TO_TAB[next] });
      }} className={`${inputCls} w-auto`}>
      <option value="recommended">Recommended</option><option value="newest">Newest</option>
      <option value="most-upvoted">Most Upvoted</option><option value="trending">Trending</option>
    </select>
  );
}
