// B12 Community API client — typed against the /api/v1/community contract.
// All server state goes through here (credentials via the central api()
// client). There is no sample/mock fallback: guests read real published
// content, participation actions surface 401 as a sign-in prompt.
import { api } from "@/lib/api";

export type ThreadType =
  | "question" | "discussion" | "article"
  | "showcase" | "code-feedback" | "resource";
export type FeedTabParam =
  | "latest" | "trending" | "popular" | "following"
  | "unanswered" | "recommended" | "saved";
export type VoteValue = 1 | -1;

export interface CommunityAuthor {
  id: string; name: string; handle?: string | null; initials?: string;
}
export interface CommunityCategory {
  id: string; slug: string; name: string; description?: string | null;
  icon?: string | null; position?: number; threadCount: number;
}
export interface CommunityTag {
  id?: string; slug: string; name: string;
  threadCount?: number; following?: boolean;
}
export interface ThreadCard {
  id: string; slug: string; type: ThreadType; title: string;
  summary?: string | null;
  category: { slug: string; name: string } | null;
  tags: { slug: string; name: string }[];
  author: CommunityAuthor;
  score: number; myVote: VoteValue | 0 | null;
  answerCount: number; commentCount: number; viewCount: number;
  acceptedPostId: string | null; status: string;
  pinned: boolean; locked: boolean;
  createdAt: string; lastActivityAt?: string | null;
  bookmarked?: boolean;
  codeSnippet?: { language?: string; code: string; filename?: string } | string | null;
}
export interface ThreadPermissions {
  canEdit: boolean; canDelete: boolean; canAccept: boolean; canModerate: boolean;
}
export interface ThreadDetail extends ThreadCard {
  body: string;
  projectId?: string | null;
  subscribedLevel?: string | null;
  permissions: ThreadPermissions;
  updatedAt?: string | null;
}
export interface CommunityPost {
  id: string; threadId: string; parentPostId: string | null;
  kind?: string | null; body: string; author: CommunityAuthor;
  score: number; myVote: VoteValue | 0 | null;
  accepted?: boolean; deleted?: boolean;
  createdAt: string; updatedAt?: string | null;
  replies?: CommunityPost[];
}
export interface PollOption { id: string; label: string; votes: number; percent?: number }
export interface CommunityPoll {
  id: string; question: string;
  selectionMode: "single" | "multiple" | string;
  closesAt?: string | null; closed: boolean;
  totalVotes: number; myOptionIds: string[]; options: PollOption[];
}
export interface ThreadResponse {
  thread: ThreadDetail; posts: CommunityPost[];
  poll: CommunityPoll | null; related: ThreadCard[];
}
export interface FeedPage { threads: ThreadCard[]; nextCursor: string | null }
export interface OverviewResponse {
  stats: Record<string, unknown>;
  trending: unknown;
  categories: CommunityCategory[];
}
export interface CreateThreadInput {
  type: ThreadType; title: string; body: string;
  categorySlug: string; tagSlugs: string[];
  codeSnippet?: { language: string; code: string } | null;
  projectId?: string | null;
  poll?: {
    question: string; options: string[];
    selectionMode: "single" | "multiple"; closesAt?: string | null;
  } | null;
  draft?: boolean;
}
export type ModerationAction =
  | "pin" | "unpin" | "lock" | "unlock" | "restrict" | "remove" | "restore";

const BASE = "/api/v1/community";
const enc = encodeURIComponent;
const send = <T,>(method: string, path: string, body?: unknown) =>
  api<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export interface FeedParams {
  tab: FeedTabParam; category?: string; type?: string; tag?: string;
  q?: string; cursor?: string | null; limit?: number;
}

export const communityApi = {
  categories: () => api<{ categories: CommunityCategory[] }>(`${BASE}/categories`),
  tags: (q?: string) =>
    api<{ tags: CommunityTag[] }>(`${BASE}/tags${q ? `?q=${enc(q)}` : ""}`),
  overview: () => api<OverviewResponse>(`${BASE}/overview`),
  feed: (p: FeedParams) => {
    const params = new URLSearchParams({ tab: p.tab, limit: String(p.limit ?? 10) });
    if (p.category) params.set("category", p.category);
    if (p.type) params.set("type", p.type);
    if (p.tag) params.set("tag", p.tag);
    if (p.q) params.set("q", p.q);
    if (p.cursor) params.set("cursor", p.cursor);
    return api<FeedPage>(`${BASE}/feed?${params}`);
  },
  search: (p: { q: string; type?: string; tag?: string; answered?: boolean; cursor?: string | null; limit?: number }) => {
    const params = new URLSearchParams({ q: p.q, limit: String(p.limit ?? 10) });
    if (p.type) params.set("type", p.type);
    if (p.tag) params.set("tag", p.tag);
    if (p.answered !== undefined) params.set("answered", String(p.answered));
    if (p.cursor) params.set("cursor", p.cursor);
    return api<{ results: unknown[]; nextCursor: string | null }>(`${BASE}/search?${params}`);
  },
  createThread: (input: CreateThreadInput) =>
    send<{ thread: ThreadDetail }>("POST", `${BASE}/threads`, input),
  thread: (idOrSlug: string) =>
    api<ThreadResponse>(`${BASE}/threads/${enc(idOrSlug)}`),
  updateThread: (id: string, patch: Partial<CreateThreadInput>) =>
    send<{ thread: ThreadDetail }>("PATCH", `${BASE}/threads/${enc(id)}`, patch),
  publishThread: (id: string) => send<{ thread: ThreadDetail }>("POST", `${BASE}/threads/${enc(id)}/publish`, {}),
  archiveThread: (id: string) => send<{ thread: ThreadDetail }>("POST", `${BASE}/threads/${enc(id)}/archive`, {}),
  deleteThread: (id: string) => send<unknown>("DELETE", `${BASE}/threads/${enc(id)}`),
  threadHistory: (id: string) =>
    api<{ revisions: Record<string, unknown>[] }>(`${BASE}/threads/${enc(id)}/history`),
  createPost: (threadId: string, input: { body: string; parentPostId?: string | null; kind?: string }) =>
    send<{ post: CommunityPost }>("POST", `${BASE}/threads/${enc(threadId)}/posts`, input),
  updatePost: (id: string, body: string) =>
    send<{ post: CommunityPost }>("PATCH", `${BASE}/posts/${enc(id)}`, { body }),
  deletePost: (id: string) => send<unknown>("DELETE", `${BASE}/posts/${enc(id)}`),
  voteThread: (id: string, value: VoteValue) =>
    send<{ score: number; myVote: VoteValue }>("PUT", `${BASE}/threads/${enc(id)}/vote`, { value }),
  unvoteThread: (id: string) =>
    send<{ score: number; myVote: 0 | null }>("DELETE", `${BASE}/threads/${enc(id)}/vote`),
  votePost: (id: string, value: VoteValue) =>
    send<{ score: number; myVote: VoteValue }>("PUT", `${BASE}/posts/${enc(id)}/vote`, { value }),
  unvotePost: (id: string) =>
    send<{ score: number; myVote: 0 | null }>("DELETE", `${BASE}/posts/${enc(id)}/vote`),
  acceptAnswer: (threadId: string, postId: string) =>
    send<unknown>("PUT", `${BASE}/threads/${enc(threadId)}/accepted-answer`, { postId }),
  removeAcceptedAnswer: (threadId: string) =>
    send<unknown>("DELETE", `${BASE}/threads/${enc(threadId)}/accepted-answer`),
  votePoll: (pollId: string, optionIds: string[]) =>
    send<{ poll: CommunityPoll }>("PUT", `${BASE}/polls/${enc(pollId)}/vote`, { optionIds }),
  closePoll: (pollId: string) =>
    send<{ poll: CommunityPoll }>("POST", `${BASE}/polls/${enc(pollId)}/close`, {}),
  bookmarkThread: (id: string) =>
    send<{ bookmarked: boolean }>("POST", `${BASE}/threads/${enc(id)}/bookmark`, {}),
  unbookmarkThread: (id: string) =>
    send<{ bookmarked: boolean }>("DELETE", `${BASE}/threads/${enc(id)}/bookmark`),
  subscribeThread: (id: string, level: string) =>
    send<{ level: string }>("POST", `${BASE}/threads/${enc(id)}/subscription`, { level }),
  unsubscribeThread: (id: string) =>
    send<unknown>("DELETE", `${BASE}/threads/${enc(id)}/subscription`),
  followTag: (slug: string) => send<unknown>("POST", `${BASE}/tags/${enc(slug)}/follow`, {}),
  unfollowTag: (slug: string) => send<unknown>("DELETE", `${BASE}/tags/${enc(slug)}/follow`),
  followUser: (userId: string) => send<unknown>("POST", `${BASE}/users/${enc(userId)}/follow`, {}),
  unfollowUser: (userId: string) => send<unknown>("DELETE", `${BASE}/users/${enc(userId)}/follow`),
  myFollowing: () => api<Record<string, unknown>>(`${BASE}/me/following`),
  myBookmarks: () => api<{ threads?: ThreadCard[]; bookmarks?: unknown[] }>(`${BASE}/me/bookmarks`),
  myStats: () => api<Record<string, unknown>>(`${BASE}/me/stats`),
  mentionSuggestions: (q: string) =>
    api<{ users: { id: string; name: string; handle?: string | null }[] }>(
      `${BASE}/mentions/suggestions?q=${enc(q)}`),
  reportThread: (id: string, reason: string, description: string) =>
    send<unknown>("POST", `${BASE}/threads/${enc(id)}/report`, { reason, description }),
  reportPost: (id: string, reason: string, description: string) =>
    send<unknown>("POST", `${BASE}/posts/${enc(id)}/report`, { reason, description }),
  moderateThread: (id: string, action: ModerationAction, reason?: string) =>
    send<unknown>("POST", `${BASE}/threads/${enc(id)}/${action}`, { reason }),
  moderatePost: (id: string, action: "remove" | "restore", reason?: string) =>
    send<unknown>("POST", `${BASE}/posts/${enc(id)}/${action}`, { reason }),
};
