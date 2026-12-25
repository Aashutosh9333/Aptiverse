"use client";
import { DiscussionFilters } from "./DiscussionFilters";
import { DiscussionSearch } from "./DiscussionSearch";
import { FeedSortControl } from "./FeedSortControl";
import { FeedViewSwitcher } from "./FeedViewSwitcher";
export function FeedToolbar() {
  return (
    <div className="space-y-3">
      <DiscussionSearch />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DiscussionFilters />
        <div className="flex items-center gap-2"><FeedSortControl /><FeedViewSwitcher /></div>
      </div>
    </div>
  );
}
