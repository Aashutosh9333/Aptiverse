// Adapters: API DTOs -> the existing approved-design view models.
// Defensive about optional/unknown-shaped aggregate payloads (overview,
// me/stats, me/following, history) so a backend field rename degrades to
// an honest empty/zero state instead of crashing the page.
import type {
  CommunityAuthor, CommunityCategory, CommunityPost, CommunityTag,
  ThreadCard, ThreadDetail,
} from "./community.api";
import type { Author as FeedAuthor, Discussion } from "../feed/types/discussion.types";
import type { Topic } from "../feed/types/topic.types";
import type { Author } from "../shared/types/community.types";
import type { DiscussionThread } from "../types/discussion.types";
import type { Answer } from "../types/answer.types";
import type { Reply } from "../types/reply.types";
import type { Revision } from "../types/revision.types";
import { initialsOf } from "../shared/utils/format";

export function timeAgo(iso?: string | null): string {
  if (!iso) return "";
  const mins = Math.max(0, (Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${Math.round(mins)} minute${Math.round(mins) === 1 ? "" : "s"} ago`;
  const hours = mins / 60;
  if (hours < 24) return `${Math.round(hours)} hour${Math.round(hours) === 1 ? "" : "s"} ago`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)} day${Math.round(days) === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function toAuthor(a: CommunityAuthor): Author {
  return {
    id: a.id, name: a.name, handle: a.handle ?? null,
    initials: a.initials || initialsOf(a.name || "?"),
    role: a.handle ? `@${a.handle}` : "Community member",
  };
}
function toFeedAuthor(a: CommunityAuthor): FeedAuthor {
  const base = toAuthor(a);
  return {
    ...base, discussions: 0, replies: 0, acceptedAnswers: 0, upvotes: 0,
  };
}

function codeOf(card: ThreadCard): { code?: string; language?: string } {
  const cs = card.codeSnippet;
  if (!cs) return {};
  if (typeof cs === "string") return { code: cs };
  return { code: cs.code, language: cs.language };
}

export function toDiscussion(card: ThreadCard, myUserId?: string | null): Discussion {
  const { code, language } = codeOf(card);
  const status = card.acceptedPostId
    ? "accepted"
    : card.type === "question" && card.answerCount === 0
      ? "unanswered"
      : card.answerCount > 0 || card.commentCount > 0
        ? "answered"
        : "open";
  return {
    id: card.id, slug: card.slug || card.id,
    authorId: card.author.id, author: toFeedAuthor(card.author),
    type: card.type, status, rawStatus: card.status,
    title: card.title, excerpt: card.summary ?? "", body: card.summary ?? "",
    code, codeLanguage: language,
    tags: card.tags.map((t) => t.name), tagSlugs: card.tags.map((t) => t.slug),
    categorySlug: card.category?.slug ?? "", categoryName: card.category?.name ?? "Community",
    topicIds: card.tags.map((t) => t.slug),
    contextLabel: card.category?.name, contextHref: undefined,
    upvotes: card.score, myVote: (card.myVote ?? 0) as 1 | -1 | 0,
    bookmarked: Boolean(card.bookmarked),
    replies: card.answerCount + card.commentCount,
    answerCount: card.answerCount, views: card.viewCount,
    createdMinutesAgo: Math.max(0, (Date.now() - new Date(card.createdAt).getTime()) / 60000),
    createdAt: card.createdAt,
    acceptedAnswer: Boolean(card.acceptedPostId), acceptedPostId: card.acceptedPostId,
    pinned: card.pinned, locked: card.locked,
    mine: Boolean(myUserId && card.author.id === myUserId),
  };
}

/** Search results may be ThreadCards or { thread } wrappers. */
export function unwrapThreadCard(item: unknown): ThreadCard | null {
  if (!item || typeof item !== "object") return null;
  const obj = item as Record<string, unknown>;
  const card = (obj.thread && typeof obj.thread === "object" ? obj.thread : obj) as ThreadCard;
  return card && typeof card.id === "string" && typeof card.title === "string" ? card : null;
}

export function toTopic(tag: CommunityTag): Topic {
  return {
    id: tag.slug, slug: tag.slug, name: tag.name,
    discussionsThisWeek: tag.threadCount ?? 0, followers: 0,
    description: `${tag.threadCount ?? 0} discussions`, following: Boolean(tag.following),
  };
}

function paragraphs(body: string): string[] {
  return body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}

function articleSections(body: string): { heading: string; body: string[] }[] {
  const parts = body.split(/^##\s+/m).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2 && !body.startsWith("##")) return [];
  return parts.map((part, i) => {
    const [first, ...rest] = part.split("\n");
    const hasHeading = i > 0 || body.startsWith("##");
    return hasHeading
      ? { heading: first.trim(), body: paragraphs(rest.join("\n")) }
      : { heading: "Introduction", body: paragraphs(part) };
  }).filter((s) => s.body.length > 0);
}

function resourcesOf(body: string): DiscussionThread["resources"] {
  const urls = Array.from(body.matchAll(/https?:\/\/[^\s)]+/g)).map((m) => m[0]);
  return Array.from(new Set(urls)).map((href) => {
    let host = href;
    try { host = new URL(href).hostname; } catch { /* keep raw */ }
    return { title: href, kind: "Link", source: host, href };
  });
}

export function toDiscussionThread(t: ThreadDetail): DiscussionThread {
  const { code, language } = codeOf(t);
  const removed = t.status === "removed";
  const status = removed ? "removed"
    : t.locked ? "locked"
    : t.acceptedPostId ? "solved"
    : t.answerCount > 0 ? "answered" : "unanswered";
  const sections = t.type === "article" ? articleSections(t.body) : [];
  return {
    id: t.id, slug: t.slug || t.id,
    code: t.category?.slug ? `#${t.category.slug}` : "Community",
    mode: t.type, status, rawStatus: t.status,
    title: t.title, community: t.category?.name ?? "Community",
    categorySlug: t.category?.slug ?? "",
    tags: t.tags.map((x) => x.name), tagSlugs: t.tags.map((x) => x.slug),
    author: toAuthor(t.author),
    askedAgo: timeAgo(t.createdAt),
    activeAgo: timeAgo(t.lastActivityAt ?? t.updatedAt ?? t.createdAt),
    createdLabel: new Date(t.createdAt).toLocaleDateString(undefined, {
      month: "short", day: "numeric", year: "numeric",
    }),
    views: t.viewCount, upvotes: t.score, myVote: (t.myVote ?? 0) as 1 | -1 | 0,
    bookmarked: Boolean(t.bookmarked), subscribedLevel: t.subscribedLevel ?? null,
    acceptedPostId: t.acceptedPostId, answerCount: t.answerCount, commentCount: t.commentCount,
    body: paragraphs(t.body), rawBody: t.body,
    codeSnippet: code ? { language: language ?? "Plain Text", code } : undefined,
    meta: [
      ["Category", t.category?.name ?? "—"],
      ["Status", t.status],
      ["Answers", String(t.answerCount)],
      ["Comments", String(t.commentCount)],
      ...(t.projectId ? [["Project", t.projectId] as [string, string]] : []),
    ],
    articleSections: sections.length ? sections : undefined,
    showcase: t.type === "showcase"
      ? { project: t.title, projectId: t.projectId ?? null, stack: t.tags.map((x) => x.name) }
      : undefined,
    resources: t.type === "resource" ? resourcesOf(t.body) : undefined,
    locked: t.locked, removed, pinned: t.pinned,
    permissions: t.permissions ?? { canEdit: false, canDelete: false, canAccept: false, canModerate: false },
  };
}

function toReply(post: CommunityPost): Reply {
  return {
    id: post.id, parentId: post.parentPostId ?? "",
    author: toAuthor(post.author), ago: timeAgo(post.createdAt),
    createdAt: post.createdAt, upvotes: post.score,
    myVote: (post.myVote ?? 0) as 1 | -1 | 0,
    body: post.deleted ? "" : post.body,
    children: (post.replies ?? []).map(toReply),
    removed: Boolean(post.deleted),
    edited: Boolean(post.updatedAt && post.updatedAt !== post.createdAt),
  };
}

/** Top-level posts become answers/comments; nested replies keep their tree.
 *  Also tolerates a flat post list (parentPostId links). */
export function toAnswers(posts: CommunityPost[], acceptedPostId: string | null): Answer[] {
  const hasNested = posts.some((p) => (p.replies?.length ?? 0) > 0);
  let roots = posts.filter((p) => !p.parentPostId);
  if (!hasNested && posts.length > roots.length) {
    const byId = new Map<string, CommunityPost>(
      posts.map((p) => [p.id, { ...p, replies: [] }]),
    );
    for (const p of byId.values()) {
      if (p.parentPostId && byId.has(p.parentPostId)) {
        byId.get(p.parentPostId)!.replies!.push(p);
      }
    }
    roots = [...byId.values()].filter((p) => !p.parentPostId || !byId.has(p.parentPostId));
  }
  return roots.map((post) => ({
    id: post.id, author: toAuthor(post.author), ago: timeAgo(post.createdAt),
    createdAt: post.createdAt, upvotes: post.score,
    myVote: (post.myVote ?? 0) as 1 | -1 | 0,
    kind: post.kind ?? "comment",
    badge: post.kind === "answer" ? "Community Answer" : undefined,
    body: post.deleted ? [] : paragraphs(post.body), rawBody: post.body,
    replies: (post.replies ?? []).map(toReply),
    removed: Boolean(post.deleted),
    edited: Boolean(post.updatedAt && post.updatedAt !== post.createdAt),
    accepted: Boolean(post.accepted) || post.id === acceptedPostId,
  }));
}

const num = (obj: Record<string, unknown>, keys: string[]): number => {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return 0;
};
const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

export interface OverviewStats { members: number; discussions: number; thisWeek: number }
export function toOverviewStats(raw: Record<string, unknown> | undefined): OverviewStats {
  const s = asRecord(raw);
  return {
    members: num(s, ["members", "memberCount", "users", "userCount", "totalMembers"]),
    discussions: num(s, ["discussions", "discussionCount", "threads", "threadCount", "totalThreads"]),
    thisWeek: num(s, ["thisWeek", "threadsThisWeek", "discussionsThisWeek", "newThisWeek", "weeklyThreads"]),
  };
}

export interface MyCommunityStats {
  discussions: number; replies: number; acceptedAnswers: number;
  /** B12 community reputation only — never verified skill evidence. */
  communityReputation: number;
}
export function toMyStats(raw: Record<string, unknown> | undefined): MyCommunityStats {
  const root = asRecord(raw);
  const s = { ...root, ...asRecord(root.stats) };
  return {
    discussions: num(s, ["discussions", "discussionCount", "threads", "threadCount", "myThreads"]),
    replies: num(s, ["replies", "replyCount", "posts", "postCount", "answers", "answerCount"]),
    acceptedAnswers: num(s, ["acceptedAnswers", "acceptedAnswerCount", "accepted"]),
    communityReputation: num(s, ["communityReputation", "reputation", "reputationScore", "score"]),
  };
}

export interface FollowingState { tagSlugs: string[]; userIds: string[] }
export function toFollowing(raw: Record<string, unknown> | undefined): FollowingState {
  const root = asRecord(raw);
  const inner = { ...root, ...asRecord(root.following) };
  const slugs = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.map((x) => typeof x === "string" ? x : String(asRecord(x).slug ?? asRecord(x).id ?? "")).filter(Boolean)
      : [];
  return {
    tagSlugs: slugs(inner.tags ?? inner.tagSlugs ?? inner.topics),
    userIds: slugs(inner.users ?? inner.userIds ?? inner.people),
  };
}

export function toRevisions(raw: Record<string, unknown>[] | undefined): Revision[] {
  return (raw ?? []).map((r, i) => {
    const author = asRecord(r.author);
    return {
      id: String(r.id ?? `rev-${i}`),
      targetId: String(r.threadId ?? r.postId ?? r.targetId ?? ""),
      targetLabel: String(r.targetLabel ?? (r.postId ? "Answer" : "Discussion")),
      authorName: String(author.name ?? r.authorName ?? "Community member"),
      ago: timeAgo(typeof r.createdAt === "string" ? r.createdAt : null),
      summary: String(r.summary ?? r.action ?? r.changeSummary ?? "Edited"),
      before: String(r.before ?? r.previousBody ?? r.previousTitle ?? "—"),
      after: String(r.after ?? r.body ?? r.title ?? "—"),
    };
  });
}

export function slugifyTag(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export type { CommunityCategory };
