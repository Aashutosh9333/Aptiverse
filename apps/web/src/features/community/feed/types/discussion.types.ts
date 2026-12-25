import type { ThreadType } from "../../services/community.api";

export type DiscussionType = ThreadType;
export type DiscussionStatus = "unanswered" | "answered" | "accepted" | "trending" | "open";
export type FeedTab =
  | "for-you" | "latest" | "trending" | "popular" | "unanswered"
  | "following" | "saved";
export type FeedSort = "recommended" | "newest" | "most-upvoted" | "trending";
export interface Author {
  id: string; name: string; role: string; initials: string;
  handle?: string | null; badge?: string;
  discussions: number; replies: number; acceptedAnswers: number; upvotes: number;
}
/** View model adapted from the API ThreadCard (see community.adapters). */
export interface Discussion {
  id: string; slug: string; authorId: string; author: Author;
  type: DiscussionType; status: DiscussionStatus; rawStatus: string;
  title: string; excerpt: string; body: string;
  code?: string; codeLanguage?: string;
  tags: string[]; tagSlugs: string[];
  categorySlug: string; categoryName: string;
  topicIds: string[]; contextLabel?: string; contextHref?: string;
  upvotes: number; myVote: 1 | -1 | 0; bookmarked: boolean;
  replies: number; answerCount: number; views: number;
  createdMinutesAgo: number; createdAt: string;
  acceptedAnswer?: boolean; acceptedPostId: string | null;
  pinned: boolean; locked: boolean;
  mine?: boolean; iReplied?: boolean;
}
export interface AdvancedFilters {
  status: "all" | DiscussionStatus; minReplies: number;
  pinnedOnly: boolean; timeRange: "all" | "today" | "week" | "month";
}
export const DEFAULT_FILTERS: AdvancedFilters = {
  status: "all", minReplies: 0, pinnedOnly: false, timeRange: "all",
};
