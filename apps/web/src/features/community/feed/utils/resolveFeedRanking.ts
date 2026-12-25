import type { FeedSort, FeedTab } from "../types/discussion.types";
/** Sorting is server-side: each sort maps to a feed tab on the API. */
export const SORT_TO_TAB: Record<FeedSort, FeedTab> = {
  recommended: "for-you", newest: "latest",
  "most-upvoted": "popular", trending: "trending",
};
export const TAB_TO_SORT: Partial<Record<FeedTab, FeedSort>> = {
  "for-you": "recommended", latest: "newest",
  popular: "most-upvoted", trending: "trending",
};
