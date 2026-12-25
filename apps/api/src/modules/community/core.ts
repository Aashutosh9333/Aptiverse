// B12 community core: pure domain rules (no DB, no authorization).
// Six actual P34 modes only. A poll is an attachable feature on any mode;
// an announcement is a moderator-pinned discussion (pinned + announcement
// flag behind community.announce) — neither is a seventh mode, and the
// API rejects "poll"/"announcement" as a thread type.

export const THREAD_TYPES = [
  "question",
  "discussion",
  "article",
  "showcase",
  "code-feedback",
  "resource",
] as const;
export type ThreadType = (typeof THREAD_TYPES)[number];

export const THREAD_STATUSES = [
  "draft",
  "published",
  "archived",
  "removed",
  "deleted",
] as const;
export type ThreadStatus = (typeof THREAD_STATUSES)[number];

export const POST_KINDS = ["ANSWER", "COMMENT"] as const;
export type PostKind = (typeof POST_KINDS)[number];

export const FEED_TABS = [
  "latest",
  "trending",
  "popular",
  "following",
  "unanswered",
  "recommended",
  "saved",
] as const;
export type FeedTab = (typeof FEED_TABS)[number];

export const SUBSCRIPTION_LEVELS = ["all", "answers", "mentions", "none"] as const;
export type SubscriptionLevel = (typeof SUBSCRIPTION_LEVELS)[number];

/**
 * Accept the frontend's level vocabulary (and common aliases) and map to
 * the stored enum: all = every post, answers = answers only, mentions =
 * mention notifications only, none = muted.
 */
export function normalizeSubscriptionLevel(
  raw: string,
): SubscriptionLevel | null {
  const v = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (["all", "all_activity", "everything", "watching"].includes(v)) return "all";
  if (["answers", "answers_only", "answer"].includes(v)) return "answers";
  if (["mentions", "mentions_only", "mention"].includes(v)) return "mentions";
  if (["none", "muted", "mute", "off", "ignore"].includes(v)) return "none";
  return null;
}

/** Accept post kind case-insensitively; "reply" is a nested comment. */
export function normalizePostKind(raw: string): "ANSWER" | "COMMENT" | null {
  const v = raw.trim().toLowerCase();
  if (v === "answer") return "ANSWER";
  if (v === "comment" || v === "reply") return "COMMENT";
  return null;
}

export const POLL_SELECTION_MODES = ["single", "multiple"] as const;
export type PollSelectionMode = (typeof POLL_SELECTION_MODES)[number];

/** Report reasons accepted by the community endpoints (B10 categories). */
export const COMMUNITY_REPORT_REASONS = [
  "spam",
  "harassment",
  "threat",
  "fraud",
  "impersonation",
  "privacy",
  "copyright",
  "inappropriate",
  "malicious",
  "educational",
  "security",
  "other",
] as const;

// ---------------------------------------------------------------------------
// Community reputation (user-confirmed exact rules).
//
// Four indicators stay separate and are never merged:
//   learning progress        = B01
//   verified skill evidence  = B03
//   professional portfolio   = B04
//   community reputation     = B12 (this ledger)
// Reputation never affects verified skill indicators.
//
//   upvote received      +2      upvote removed    -2
//   downvote received    -1      downvote removed  +1
//   accepted by another +10      accepted removed -10
//   create discussion     0      submit answer      0
//   self-voting: not allowed (refused before any event can exist)
// Worked example: 25 upvotes, 3 downvotes, 5 accepted
//   = 25*2 - 3*1 + 5*10 = 97.
// ---------------------------------------------------------------------------

export const REPUTATION_POINTS = {
  upvoteReceived: 2,
  downvoteReceived: -1,
  acceptedAnswer: 10,
  upvoteRemoved: -2,
  downvoteRemoved: 1,
  acceptedRemoved: -10,
  createDiscussion: 0,
  submitAnswer: 0,
} as const;

/** Points for a vote transition from `from` (0 = no vote) to `to`. */
export function voteTransitionPoints(from: number, to: number): number {
  const value = (v: number) =>
    v === 1
      ? REPUTATION_POINTS.upvoteReceived
      : v === -1
        ? REPUTATION_POINTS.downvoteReceived
        : 0;
  return value(to) - value(from);
}

export function reputationTotal(input: {
  upvotes: number;
  downvotes: number;
  acceptedAnswers: number;
}): number {
  return (
    input.upvotes * REPUTATION_POINTS.upvoteReceived +
    input.downvotes * REPUTATION_POINTS.downvoteReceived +
    input.acceptedAnswers * REPUTATION_POINTS.acceptedAnswer
  );
}

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

export function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug.length >= 2 ? slug : "discussion";
}

export function summarize(body: string, max = 220): string {
  const text = body.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const MAX_MENTIONS_PER_BODY = 10;
const MENTION_RE = /(?:^|[\s(])@([a-z0-9][a-z0-9_-]{1,39})\b/gi;

/**
 * Extract @handle mentions (normalized lowercase, deduped, bounded).
 * Handles follow the B04 profile-handle charset; emails (name@host) do
 * not match because the @ must follow whitespace/start/parenthesis.
 */
export function parseMentions(body: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const match of body.matchAll(MENTION_RE)) {
    const handle = match[1].toLowerCase();
    if (seen.has(handle)) continue;
    seen.add(handle);
    found.push(handle);
    if (found.length >= MAX_MENTIONS_PER_BODY) break;
  }
  return found;
}

// ---------------------------------------------------------------------------
// Cursor pagination (opaque offset cursor; ordering is server-defined per
// tab, pinned first where applicable). Invalid cursors are rejected by the
// caller as a validation error — never silently treated as page one.
// ---------------------------------------------------------------------------

export function encodeCursor(offset: number): string {
  return Buffer.from(JSON.stringify({ o: offset }), "utf8").toString(
    "base64url",
  );
}

export function decodeCursor(cursor: string | undefined): number | null {
  if (cursor === undefined) return 0;
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as { o?: unknown };
    if (
      typeof parsed.o !== "number" ||
      !Number.isInteger(parsed.o) ||
      parsed.o < 0 ||
      parsed.o > 100_000
    ) {
      return null;
    }
    return parsed.o;
  } catch {
    return null;
  }
}

export function pageLimit(raw: unknown, fallback = 20, max = 50): number {
  const n = Number(raw ?? fallback);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(1, Math.floor(n)));
}

// ---------------------------------------------------------------------------
// Poll maths
// ---------------------------------------------------------------------------

export function pollPercents(votes: number[]): number[] {
  const total = votes.reduce((a, b) => a + b, 0);
  if (total === 0) return votes.map(() => 0);
  return votes.map((v) => Math.round((v / total) * 1000) / 10);
}

export function isPollClosed(
  poll: { closedAt: Date | null; closesAt: Date | null },
  now = new Date(),
): boolean {
  return Boolean(
    poll.closedAt || (poll.closesAt && poll.closesAt.getTime() <= now.getTime()),
  );
}

// ---------------------------------------------------------------------------
// Visibility / participation predicates (single definition, used by every
// read path so drafts/removed/restricted can never leak through one route)
// ---------------------------------------------------------------------------

export interface ThreadVisibilityRow {
  status: string;
  restricted: boolean;
  authorId: string;
  /** B14: cohort-private thread when set. */
  cohortId?: string | null;
}

/** Publicly listable: published or archived, not restricted, and not
 *  cohort-private (B14 cohort threads never enter public feeds). */
export function isPubliclyListable(thread: ThreadVisibilityRow): boolean {
  return (
    (thread.status === "published" || thread.status === "archived") &&
    !thread.restricted &&
    !thread.cohortId
  );
}

/**
 * Direct-read visibility. Drafts are author-only; removed/deleted/
 * restricted are author + moderator only (indistinguishable 404 for
 * everyone else). Archived stays readable. Cohort-private threads
 * (B14) are author + moderator here; the route layer additionally
 * admits active cohort members after a membership lookup.
 */
export function canReadThread(
  thread: ThreadVisibilityRow,
  viewerId: string | null,
  canModerate: boolean,
): boolean {
  if (thread.cohortId) {
    if (canModerate) return true;
    return viewerId !== null && viewerId === thread.authorId;
  }
  if (isPubliclyListable(thread)) return true;
  if (canModerate) return true;
  return viewerId !== null && viewerId === thread.authorId;
}

/** New posts require a published, unlocked, unrestricted thread. */
export function canPostToThread(thread: {
  status: string;
  locked: boolean;
  restricted: boolean;
}): boolean {
  return thread.status === "published" && !thread.locked && !thread.restricted;
}

export const iso = (d: Date | string | null | undefined): string | null =>
  d ? new Date(d).toISOString() : null;
