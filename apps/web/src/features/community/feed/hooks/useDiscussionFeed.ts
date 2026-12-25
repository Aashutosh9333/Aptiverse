"use client";
import { useFeedData } from "../../hooks/useCommunity";
/** Cursor-paginated server feed (see hooks/useCommunity.useFeedData). */
export function useDiscussionFeed() {
  const feed = useFeedData();
  return {
    filtered: feed.discussions, visible: feed.discussions,
    hasMore: feed.hasNextPage, ...feed,
  };
}
