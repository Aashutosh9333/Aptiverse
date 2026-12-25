"use client";
// TanStack Query layer for B12 Community. Server state lives here (query
// cache); Zustand stores hold UI state only. Participation mutations are
// optimistic with rollback, and a 401 (or a known guest) opens the
// sign-in prompt instead of silently failing or falling back to sample data.
import { useEffect, useMemo, useState } from "react";
import {
  useInfiniteQuery, useMutation, useQuery, useQueryClient,
  type InfiniteData, type QueryClient,
} from "@tanstack/react-query";
import { ApiError, authApi } from "@/lib/api";
import {
  communityApi, type CommunityPoll, type CommunityPost, type CreateThreadInput,
  type FeedPage, type FeedTabParam, type ModerationAction, type ThreadCard,
  type ThreadResponse, type VoteValue,
} from "../services/community.api";
import {
  toAnswers, toDiscussion, toDiscussionThread, toFollowing, toMyStats,
  toOverviewStats, toRevisions, toTopic, unwrapThreadCard,
} from "../services/community.adapters";
import { useFeedStore } from "../feed/store/discussion-feed-ui.store";
import { useCommunityStore } from "../store/community-ui.store";
import type { Participant } from "../types/discussion.types";

export const communityKeys = {
  all: ["community"] as const,
  feed: (params: string) => ["community", "feed", params] as const,
  thread: (key: string) => ["community", "thread", key] as const,
  overview: ["community", "overview"] as const,
  categories: ["community", "categories"] as const,
  tags: (q: string) => ["community", "tags", q] as const,
  myStats: ["community", "me-stats"] as const,
  myFollowing: ["community", "me-following"] as const,
  history: (id: string) => ["community", "history", id] as const,
  mentions: (q: string) => ["community", "mentions", q] as const,
};

export function useMe() {
  const me = useQuery({
    queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: 60_000,
  });
  return {
    user: me.data?.user ?? null,
    signedIn: Boolean(me.data?.user),
    meLoading: me.isLoading,
  };
}

function promptSignIn() {
  useFeedStore.setState({ signInPrompt: true });
  useCommunityStore.setState({ signInPrompt: true });
}
function notifyBoth(msg: string) {
  useFeedStore.getState().notify(msg);
  useCommunityStore.getState().notify(msg);
}
function handleMutationError(error: unknown) {
  if (error instanceof ApiError && error.isUnauthorized) {
    promptSignIn();
    return;
  }
  notifyBoth(error instanceof Error ? error.message : "Something went wrong. Please retry.");
}

/** Returns true when signed in; otherwise opens the sign-in prompt. */
export function useRequireAuth() {
  const { signedIn, meLoading } = useMe();
  return {
    signedIn, meLoading,
    requireAuth: () => {
      if (signedIn) return true;
      if (!meLoading) promptSignIn();
      return false;
    },
  };
}

// ---------- cache patching (optimistic updates + rollback) ----------
type Snapshot = [readonly unknown[], unknown][];
function snapshot(qc: QueryClient, prefix: readonly unknown[]): Snapshot {
  return qc.getQueriesData({ queryKey: prefix }).map(([k, d]) => [k, d] as [readonly unknown[], unknown]);
}
function restore(qc: QueryClient, snap: Snapshot) {
  for (const [key, data] of snap) qc.setQueryData(key, data);
}
function patchFeedCards(qc: QueryClient, fn: (card: ThreadCard) => ThreadCard) {
  for (const [key, data] of qc.getQueriesData<InfiniteData<FeedPage>>({ queryKey: ["community", "feed"] })) {
    if (!data) continue;
    qc.setQueryData(key, {
      ...data,
      pages: data.pages.map((p) => ({ ...p, threads: p.threads.map(fn) })),
    });
  }
}
function patchThread(qc: QueryClient, fn: (data: ThreadResponse) => ThreadResponse) {
  for (const [key, data] of qc.getQueriesData<ThreadResponse>({ queryKey: ["community", "thread"] })) {
    if (data) qc.setQueryData(key, fn(data));
  }
}
function patchThreadEverywhere(
  qc: QueryClient, threadId: string,
  fn: (card: ThreadCard) => ThreadCard,
) {
  patchFeedCards(qc, (c) => (c.id === threadId ? fn(c) : c));
  patchThread(qc, (d) => (d.thread.id === threadId ? { ...d, thread: { ...d.thread, ...fn(d.thread) } } : d));
}
function mapPosts(posts: CommunityPost[], fn: (p: CommunityPost) => CommunityPost): CommunityPost[] {
  return posts.map((p) => fn({ ...p, replies: p.replies ? mapPosts(p.replies, fn) : p.replies }));
}
function patchPostEverywhere(
  qc: QueryClient, postId: string,
  fn: (p: CommunityPost) => CommunityPost,
) {
  patchThread(qc, (d) => ({ ...d, posts: mapPosts(d.posts, (p) => (p.id === postId ? fn(p) : p)) }));
}
function invalidateCommunity(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: ["community", "feed"] });
  void qc.invalidateQueries({ queryKey: ["community", "thread"] });
  void qc.invalidateQueries({ queryKey: communityKeys.overview });
}

// ---------- read queries ----------
export function useOverview() {
  const q = useQuery({
    queryKey: communityKeys.overview, queryFn: communityApi.overview, staleTime: 60_000,
  });
  return { ...q, stats: toOverviewStats(q.data?.stats), categories: q.data?.categories ?? [] };
}
export function useCategories() {
  const overview = useOverview();
  const q = useQuery({
    queryKey: communityKeys.categories, queryFn: communityApi.categories, staleTime: 5 * 60_000,
  });
  return { ...q, categories: q.data?.categories ?? overview.categories };
}
export function useTags(search = "") {
  const q = useQuery({
    queryKey: communityKeys.tags(search),
    queryFn: () => communityApi.tags(search || undefined),
    staleTime: 60_000,
  });
  return { ...q, tags: q.data?.tags ?? [], topics: (q.data?.tags ?? []).map(toTopic) };
}
export function useMyStats() {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: communityKeys.myStats, queryFn: communityApi.myStats,
    enabled: signedIn, retry: false,
  });
  return { ...q, stats: toMyStats(q.data) };
}
export function useMyFollowing() {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: communityKeys.myFollowing, queryFn: communityApi.myFollowing,
    enabled: signedIn, retry: false,
  });
  return { ...q, following: toFollowing(q.data) };
}
export function useMentionSuggestions(query: string) {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: communityKeys.mentions(query),
    queryFn: () => communityApi.mentionSuggestions(query),
    enabled: signedIn && query.trim().length > 0, staleTime: 30_000, retry: false,
  });
  return { ...q, users: q.data?.users ?? [] };
}
export function useThreadHistory(threadId: string, enabled: boolean) {
  const q = useQuery({
    queryKey: communityKeys.history(threadId),
    queryFn: () => communityApi.threadHistory(threadId),
    enabled: enabled && Boolean(threadId), retry: false,
  });
  return { ...q, revisions: toRevisions(q.data?.revisions) };
}

function useDebounced(value: string, ms = 300): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

const TAB_PARAM: Record<string, FeedTabParam> = {
  "for-you": "recommended", latest: "latest", trending: "trending",
  popular: "popular", unanswered: "unanswered",
  following: "following", saved: "saved",
};

/** P33 feed: cursor-paginated, tab/filter/search driven by the UI store. */
export function useFeedData() {
  const tab = useFeedStore((s) => s.tab);
  const query = useFeedStore((s) => s.query);
  const typeFilter = useFeedStore((s) => s.typeFilter);
  const topicFilter = useFeedStore((s) => s.topicFilter);
  const tagFilter = useFeedStore((s) => s.tagFilter);
  const advanced = useFeedStore((s) => s.advanced);
  const { user, signedIn, meLoading } = useMe();
  const debouncedQuery = useDebounced(query.trim());
  const searching = debouncedQuery.length > 0;
  const tabParam = TAB_PARAM[tab] ?? "recommended";
  const authTab = tabParam === "following" || tabParam === "saved";
  const paramsKey = JSON.stringify({
    tabParam, searching, q: debouncedQuery, typeFilter, topicFilter, tagFilter,
    status: advanced.status, signedIn,
  });

  const feed = useInfiniteQuery({
    queryKey: communityKeys.feed(paramsKey),
    enabled: !meLoading && (!authTab || signedIn),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<FeedPage> => {
      if (searching) {
        const res = await communityApi.search({
          q: debouncedQuery,
          type: typeFilter !== "all" ? typeFilter : undefined,
          tag: tagFilter || undefined,
          answered: advanced.status === "unanswered" ? false
            : advanced.status === "answered" || advanced.status === "accepted" ? true
            : undefined,
          cursor: pageParam, limit: 10,
        });
        return {
          threads: res.results.map(unwrapThreadCard).filter((c): c is ThreadCard => c !== null),
          nextCursor: res.nextCursor,
        };
      }
      return communityApi.feed({
        tab: tabParam,
        category: topicFilter !== "all" ? topicFilter : undefined,
        type: typeFilter !== "all" ? typeFilter : undefined,
        tag: tagFilter || undefined,
        cursor: pageParam, limit: 10,
      });
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const discussions = useMemo(() => {
    const cards = feed.data?.pages.flatMap((p) => p.threads) ?? [];
    const seen = new Set<string>();
    let list = cards
      .filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)))
      .map((c) => toDiscussion(c, user?.id));
    // Client-side refinement of the loaded pages for filters the API
    // contract does not expose (category during search, pinned, recency).
    if (searching && topicFilter !== "all") list = list.filter((d) => d.categorySlug === topicFilter);
    if (advanced.status !== "all" && !searching) {
      list = list.filter((d) => d.status === advanced.status);
    }
    if (advanced.minReplies > 0) list = list.filter((d) => d.replies >= advanced.minReplies);
    if (advanced.pinnedOnly) list = list.filter((d) => d.pinned);
    const maxAge = { all: Infinity, today: 1440, week: 10080, month: 43200 }[advanced.timeRange];
    if (maxAge !== Infinity) list = list.filter((d) => d.createdMinutesAgo <= maxAge);
    return list;
  }, [feed.data, user?.id, searching, topicFilter, advanced]);

  return {
    discussions, searching, signedIn, meLoading, authTab,
    isLoading: feed.isLoading || meLoading,
    isFetching: feed.isFetching,
    isFetchingNextPage: feed.isFetchingNextPage,
    hasNextPage: Boolean(feed.hasNextPage),
    fetchNextPage: feed.fetchNextPage,
    error: feed.error, refetch: feed.refetch,
  };
}

/** P34 thread: retrieval by slug or id, adapted for the mode components. */
export function useThreadData() {
  const threadKey = useCommunityStore((s) => s.threadId);
  const { user, signedIn, meLoading } = useMe();
  const q = useQuery({
    queryKey: communityKeys.thread(threadKey),
    queryFn: () => communityApi.thread(threadKey),
    enabled: Boolean(threadKey), retry: false,
  });
  const data = q.data;
  const discussion = useMemo(
    () => (data ? toDiscussionThread(data.thread) : null), [data]);
  const answers = useMemo(
    () => (data ? toAnswers(data.posts, data.thread.acceptedPostId) : []), [data]);
  const related = useMemo(
    () => (data?.related ?? []).map((c) => toDiscussion(c, user?.id)), [data, user?.id]);
  const participants = useMemo<Participant[]>(() => {
    if (!discussion) return [];
    const counts = new Map<string, Participant>();
    const add = (author: Participant["author"], by: number) => {
      const existing = counts.get(author.id);
      if (existing) existing.contributions += by;
      else counts.set(author.id, { author, contributions: by });
    };
    add(discussion.author, 1);
    const walk = (list: typeof answers) => {
      for (const a of list) {
        add(a.author, 1);
        const walkReplies = (replies: typeof a.replies) => {
          for (const r of replies) { add(r.author, 1); walkReplies(r.children); }
        };
        walkReplies(a.replies);
      }
    };
    walk(answers);
    return [...counts.values()].sort((a, b) => b.contributions - a.contributions);
  }, [discussion, answers]);

  return {
    raw: data ?? null, discussion, answers, related, participants,
    poll: data?.poll ?? null,
    mode: discussion?.mode ?? "question",
    acceptedId: data?.thread.acceptedPostId ?? null,
    isLoading: q.isLoading, error: q.error, refetch: q.refetch,
    signedIn, meLoading, user,
  };
}

// ---------- mutations ----------
interface VoteTarget { id: string; myVote: 1 | -1 | 0 }

export function useCommunityActions() {
  const qc = useQueryClient();
  const { requireAuth, signedIn } = useRequireAuth();

  const vote = useMutation({
    mutationFn: async (v: { kind: "thread" | "post"; id: string; current: 1 | -1 | 0; next: VoteValue | 0 }) => {
      if (v.kind === "thread") {
        return v.next === 0 ? communityApi.unvoteThread(v.id) : communityApi.voteThread(v.id, v.next);
      }
      return v.next === 0 ? communityApi.unvotePost(v.id) : communityApi.votePost(v.id, v.next);
    },
    onMutate: (v) => {
      const snap = [...snapshot(qc, ["community", "feed"]), ...snapshot(qc, ["community", "thread"])];
      const delta = v.next - v.current;
      if (v.kind === "thread") {
        patchThreadEverywhere(qc, v.id, (c) => ({ ...c, score: c.score + delta, myVote: v.next }));
      } else {
        patchPostEverywhere(qc, v.id, (p) => ({ ...p, score: p.score + delta, myVote: v.next }));
      }
      return { snap };
    },
    onError: (error, _v, ctx) => { if (ctx) restore(qc, ctx.snap); handleMutationError(error); },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: communityKeys.myStats });
    },
  });

  const bookmark = useMutation({
    mutationFn: (v: { id: string; bookmarked: boolean }) =>
      v.bookmarked ? communityApi.unbookmarkThread(v.id) : communityApi.bookmarkThread(v.id),
    onMutate: (v) => {
      const snap = [...snapshot(qc, ["community", "feed"]), ...snapshot(qc, ["community", "thread"])];
      patchThreadEverywhere(qc, v.id, (c) => ({ ...c, bookmarked: !v.bookmarked }));
      return { snap };
    },
    onError: (error, _v, ctx) => { if (ctx) restore(qc, ctx.snap); handleMutationError(error); },
    onSuccess: (_d, v) => notifyBoth(v.bookmarked ? "Removed from saved discussions." : "Saved. Find it under the Saved tab."),
  });

  const followTag = useMutation({
    mutationFn: (v: { slug: string; following: boolean }) =>
      v.following ? communityApi.unfollowTag(v.slug) : communityApi.followTag(v.slug),
    onMutate: (v) => {
      const snap = snapshot(qc, ["community", "tags"]);
      for (const [key, data] of qc.getQueriesData<{ tags: { slug: string; following?: boolean }[] }>({ queryKey: ["community", "tags"] })) {
        if (data) qc.setQueryData(key, { tags: data.tags.map((t) => t.slug === v.slug ? { ...t, following: !v.following } : t) });
      }
      return { snap };
    },
    onError: (error, _v, ctx) => { if (ctx) restore(qc, ctx.snap); handleMutationError(error); },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: communityKeys.myFollowing });
      void qc.invalidateQueries({ queryKey: ["community", "feed"] });
    },
  });

  const followUser = useMutation({
    mutationFn: (v: { userId: string; following: boolean }) =>
      v.following ? communityApi.unfollowUser(v.userId) : communityApi.followUser(v.userId),
    onError: handleMutationError,
    onSettled: () => void qc.invalidateQueries({ queryKey: communityKeys.myFollowing }),
  });

  const doVote = (kind: "thread" | "post", target: VoteTarget, value: VoteValue) => {
    if (!requireAuth()) return;
    const next = (target.myVote === value ? 0 : value) as VoteValue | 0;
    vote.mutate({ kind, id: target.id, current: target.myVote, next });
  };

  return {
    signedIn, requireAuth,
    voteThread: (target: VoteTarget, value: VoteValue) => doVote("thread", target, value),
    votePost: (target: VoteTarget, value: VoteValue) => doVote("post", target, value),
    toggleBookmark: (target: { id: string; bookmarked: boolean }) => {
      if (requireAuth()) bookmark.mutate(target);
    },
    toggleFollowTag: (slug: string, following: boolean) => {
      if (requireAuth()) followTag.mutate({ slug, following });
    },
    toggleFollowUser: (userId: string, following: boolean) => {
      if (requireAuth()) followUser.mutate({ userId, following });
    },
  };
}

export function useCreateThread() {
  const qc = useQueryClient();
  const { requireAuth } = useRequireAuth();
  const mutation = useMutation({
    mutationFn: (input: CreateThreadInput) => communityApi.createThread(input),
    onError: handleMutationError,
    onSuccess: () => invalidateCommunity(qc),
  });
  return {
    ...mutation,
    create: async (input: CreateThreadInput) => {
      if (!requireAuth()) return null;
      const res = await mutation.mutateAsync(input);
      return res.thread;
    },
  };
}

export function useThreadActions() {
  const qc = useQueryClient();
  const { requireAuth, signedIn } = useRequireAuth();
  const threadKey = useCommunityStore((s) => s.threadId);
  const threadId = qc.getQueryData<ThreadResponse>(communityKeys.thread(threadKey))?.thread.id ?? threadKey;

  const afterChange = () => invalidateCommunity(qc);
  const wrap = <T,>(fn: () => Promise<T>): Promise<T | null> =>
    requireAuth() ? fn() : Promise.resolve(null);

  const createPost = useMutation({
    mutationFn: (v: { body: string; parentPostId?: string | null; kind?: string }) =>
      communityApi.createPost(threadId, v),
    onError: handleMutationError, onSuccess: afterChange,
  });
  const updatePost = useMutation({
    mutationFn: (v: { id: string; body: string }) => communityApi.updatePost(v.id, v.body),
    onError: handleMutationError, onSuccess: afterChange,
  });
  const deletePost = useMutation({
    mutationFn: (id: string) => communityApi.deletePost(id),
    onError: handleMutationError, onSuccess: afterChange,
  });
  const accept = useMutation({
    mutationFn: (postId: string | null) =>
      postId ? communityApi.acceptAnswer(threadId, postId) : communityApi.removeAcceptedAnswer(threadId),
    onMutate: (postId) => {
      const snap = snapshot(qc, ["community", "thread"]);
      patchThread(qc, (d) => d.thread.id !== threadId ? d : {
        ...d,
        thread: { ...d.thread, acceptedPostId: postId },
        posts: mapPosts(d.posts, (p) => ({ ...p, accepted: p.id === postId })),
      });
      return { snap };
    },
    onError: (error, _v, ctx) => { if (ctx) restore(qc, ctx.snap); handleMutationError(error); },
    onSuccess: (_d, postId) => {
      notifyBoth(postId ? "Answer accepted — question marked Solved." : "Accepted answer removed.");
      afterChange();
      void qc.invalidateQueries({ queryKey: communityKeys.myStats });
    },
  });
  const pollVote = useMutation({
    mutationFn: (v: { pollId: string; optionIds: string[] }) =>
      communityApi.votePoll(v.pollId, v.optionIds),
    onError: handleMutationError,
    onSuccess: (res) => patchThread(qc, (d) => ({ ...d, poll: res.poll as CommunityPoll })),
  });
  const pollClose = useMutation({
    mutationFn: (pollId: string) => communityApi.closePoll(pollId),
    onError: handleMutationError,
    onSuccess: (res) => {
      patchThread(qc, (d) => ({ ...d, poll: res.poll as CommunityPoll }));
      notifyBoth("Poll closed.");
    },
  });
  const subscription = useMutation({
    mutationFn: (level: string | null) =>
      level ? communityApi.subscribeThread(threadId, level) : communityApi.unsubscribeThread(threadId),
    onMutate: (level) => {
      const snap = snapshot(qc, ["community", "thread"]);
      patchThread(qc, (d) => d.thread.id === threadId
        ? { ...d, thread: { ...d.thread, subscribedLevel: level } } : d);
      return { snap };
    },
    onError: (error, _v, ctx) => { if (ctx) restore(qc, ctx.snap); handleMutationError(error); },
  });
  const report = useMutation({
    mutationFn: (v: { kind: "thread" | "post"; id: string; reason: string; description: string }) =>
      v.kind === "thread"
        ? communityApi.reportThread(v.id, v.reason, v.description)
        : communityApi.reportPost(v.id, v.reason, v.description),
    onError: handleMutationError,
    onSuccess: () => notifyBoth("Report submitted. Moderators review evidence before any action."),
  });
  const moderate = useMutation({
    mutationFn: (v: { kind: "thread" | "post"; id: string; action: ModerationAction; reason?: string }) =>
      v.kind === "thread"
        ? communityApi.moderateThread(v.id, v.action, v.reason)
        : communityApi.moderatePost(v.id, v.action as "remove" | "restore", v.reason),
    onError: handleMutationError,
    onSuccess: (_d, v) => { notifyBoth(`Moderation action applied: ${v.action}.`); afterChange(); },
  });
  const updateThread = useMutation({
    mutationFn: (patch: Partial<CreateThreadInput>) => communityApi.updateThread(threadId, patch),
    onError: handleMutationError, onSuccess: afterChange,
  });
  const deleteThread = useMutation({
    mutationFn: (id: string) => communityApi.deleteThread(id),
    onError: handleMutationError, onSuccess: afterChange,
  });
  const publishThread = useMutation({
    mutationFn: () => communityApi.publishThread(threadId),
    onError: handleMutationError,
    onSuccess: () => { notifyBoth("Discussion published."); afterChange(); },
  });
  const archiveThread = useMutation({
    mutationFn: () => communityApi.archiveThread(threadId),
    onError: handleMutationError,
    onSuccess: () => { notifyBoth("Discussion archived."); afterChange(); },
  });

  return {
    signedIn, requireAuth, threadId,
    createPost: (v: { body: string; parentPostId?: string | null; kind?: string }) =>
      wrap(() => createPost.mutateAsync(v)),
    updatePost: (id: string, body: string) => wrap(() => updatePost.mutateAsync({ id, body })),
    deletePost: (id: string) => wrap(() => deletePost.mutateAsync(id)),
    accept: (postId: string | null) => wrap(() => accept.mutateAsync(postId)),
    votePoll: (pollId: string, optionIds: string[]) =>
      wrap(() => pollVote.mutateAsync({ pollId, optionIds })),
    closePoll: (pollId: string) => wrap(() => pollClose.mutateAsync(pollId)),
    setSubscription: (level: string | null) => wrap(() => subscription.mutateAsync(level)),
    report: (v: { kind: "thread" | "post"; id: string; reason: string; description: string }) =>
      wrap(() => report.mutateAsync(v)),
    moderate: (v: { kind: "thread" | "post"; id: string; action: ModerationAction; reason?: string }) =>
      wrap(() => moderate.mutateAsync(v)),
    updateThread: (patch: Partial<CreateThreadInput>) =>
      wrap(() => updateThread.mutateAsync(patch)),
    deleteThread: (id: string) => wrap(() => deleteThread.mutateAsync(id)),
    publishThread: () => wrap(() => publishThread.mutateAsync()),
    archiveThread: () => wrap(() => archiveThread.mutateAsync()),
    isPending: createPost.isPending || updatePost.isPending || deletePost.isPending,
  };
}
