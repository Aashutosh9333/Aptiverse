// B12 community service: DTOs, viewer context (blocks/moderator), the
// reputation ledger writer, preference-gated notifications, mentions and
// achievement evaluation. PostgreSQL is authoritative; realtime emits go
// through the B07 per-user broadcaster seam after persistence (a missed
// emit is never data loss — clients reconcile from REST).
import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "../../shared/errors.js";
import { evaluateAchievements, recordActivity } from "../activity/service.js";
import { notify } from "../admin/shared.js";
import {
  hasPermission,
  loadAdminActor,
  type Permission,
} from "../authorization/core.js";
import { broadcastToUser } from "../messaging/events.js";
import { activeRestrictions } from "../moderation/enforcement.js";
import { shouldNotifyInApp } from "../settings/core.js";
import {
  initialsOf,
  iso,
  parseMentions,
  pollPercents,
  slugifyTitle,
  summarize,
} from "./core.js";

export type Tx = Prisma.TransactionClient;
export type DbLike = typeof db | Tx;

export const authorSelect = {
  id: true,
  name: true,
  profile: {
    select: { handle: true, displayName: true, visibility: true, restricted: true },
  },
} as const;

export const threadInclude = {
  category: { select: { slug: true, name: true } },
  author: { select: authorSelect },
  tags: {
    orderBy: { position: "asc" },
    include: { tag: { select: { slug: true, name: true } } },
  },
} as const;

export const postInclude = {
  author: { select: authorSelect },
} as const;

export type ThreadRow = Prisma.DiscussionThreadGetPayload<{
  include: typeof threadInclude;
}>;
export type PostRow = Prisma.DiscussionPostGetPayload<{
  include: typeof postInclude;
}>;

export interface AuthorDto {
  id: string;
  name: string;
  handle: string | null;
  initials: string;
}

export function authorDto(author: {
  id: string;
  name: string;
  profile: {
    handle: string | null;
    displayName: string;
    visibility: string;
    restricted: boolean;
  } | null;
}): AuthorDto {
  const name =
    author.profile && !author.profile.restricted && author.profile.displayName
      ? author.profile.displayName
      : author.name;
  return {
    id: author.id,
    name,
    handle:
      author.profile && !author.profile.restricted
        ? author.profile.handle
        : null,
    initials: initialsOf(name),
  };
}

export interface ViewerThreadState {
  myVote: number;
  bookmarked: boolean;
}

export function threadCardDto(
  thread: ThreadRow,
  state: ViewerThreadState = { myVote: 0, bookmarked: false },
) {
  return {
    id: thread.id,
    slug: thread.slug,
    type: thread.type,
    title: thread.title,
    summary: thread.summary || summarize(thread.body),
    category: thread.category,
    tags: thread.tags.map((t) => t.tag),
    author: authorDto(thread.author),
    score: thread.score,
    myVote: state.myVote,
    answerCount: thread.answerCount,
    commentCount: thread.commentCount,
    viewCount: thread.viewCount,
    acceptedPostId: thread.acceptedPostId,
    status: thread.status,
    pinned: thread.pinned,
    announcement: thread.announcement,
    locked: thread.locked,
    restricted: thread.restricted,
    createdAt: iso(thread.createdAt),
    lastActivityAt: iso(thread.lastActivityAt),
    bookmarked: state.bookmarked,
  };
}

export type ThreadCardDto = ReturnType<typeof threadCardDto>;

export function threadDetailDto(
  thread: ThreadRow,
  state: ViewerThreadState,
  extra: {
    subscribedLevel: string | null;
    permissions: {
      canEdit: boolean;
      canDelete: boolean;
      canAccept: boolean;
      canModerate: boolean;
    };
    reputationOfAuthor: number;
    attachments?: unknown[];
  },
) {
  return {
    ...threadCardDto(thread, state),
    body: thread.body,
    codeSnippet: thread.codeSnippet
      ? {
          language: thread.codeLanguage ?? "text",
          code: thread.codeSnippet,
          filename: thread.codeFilename ?? undefined,
        }
      : null,
    projectId: thread.projectId,
    subscribedLevel: extra.subscribedLevel,
    permissions: extra.permissions,
    reputationOfAuthor: extra.reputationOfAuthor,
    publishedAt: iso(thread.publishedAt),
    editedAt: iso(thread.editedAt),
    attachments: extra.attachments ?? [],
  };
}

export interface PostDto {
  id: string;
  threadId: string;
  parentPostId: string | null;
  kind: string;
  body: string;
  author: AuthorDto;
  score: number;
  myVote: number;
  accepted: boolean;
  deleted: boolean;
  hidden?: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  replies: PostDto[];
}

/**
 * Build the nested post tree. Removed/deleted posts are tombstones (body
 * withheld, replies preserved). Posts by authors in a block relationship
 * with the viewer are hidden the same way (moderators/author unaffected).
 */
export function buildPostTree(
  posts: PostRow[],
  opts: {
    acceptedPostId: string | null;
    myVotes: Map<string, number>;
    blockedAuthorIds: Set<string>;
    viewerId: string | null;
    canModerate: boolean;
  },
): PostDto[] {
  const byId = new Map<string, PostDto>();
  const roots: PostDto[] = [];
  const sorted = [...posts].sort(
    (a, b) =>
      a.createdAt.getTime() - b.createdAt.getTime() ||
      a.id.localeCompare(b.id),
  );
  for (const post of sorted) {
    const tombstone = post.status !== "published";
    const blockedHidden =
      !tombstone &&
      !opts.canModerate &&
      opts.viewerId !== post.authorId &&
      opts.blockedAuthorIds.has(post.authorId);
    const dto: PostDto = {
      id: post.id,
      threadId: post.threadId,
      parentPostId: post.parentPostId,
      kind: post.kind,
      body: tombstone || blockedHidden ? "" : post.body,
      author: authorDto(post.author),
      score: post.score,
      myVote: opts.myVotes.get(post.id) ?? 0,
      accepted: opts.acceptedPostId === post.id,
      deleted: tombstone || blockedHidden,
      ...(blockedHidden ? { hidden: true } : {}),
      createdAt: iso(post.createdAt),
      updatedAt: iso(post.updatedAt),
      replies: [],
    };
    byId.set(post.id, dto);
  }
  for (const post of sorted) {
    const dto = byId.get(post.id)!;
    const parent = post.parentPostId ? byId.get(post.parentPostId) : undefined;
    if (parent) parent.replies.push(dto);
    else roots.push(dto);
  }
  // Accepted answer first among top-level answers, then score, then age.
  const rank = (p: PostDto) =>
    (p.accepted ? 0 : 1) * 1_000_000 - p.score;
  roots.sort((a, b) => {
    if (a.kind === "ANSWER" && b.kind === "ANSWER") return rank(a) - rank(b);
    if (a.kind === "ANSWER") return -1;
    if (b.kind === "ANSWER") return 1;
    return 0;
  });
  return roots;
}

export type PollRow = Prisma.DiscussionPollGetPayload<{
  include: { options: true };
}>;

export function pollDto(
  poll: PollRow,
  voteCounts: Map<string, number>,
  myOptionIds: string[],
) {
  const options = [...poll.options].sort((a, b) => a.position - b.position);
  const counts = options.map((o) => voteCounts.get(o.id) ?? 0);
  const percents = pollPercents(counts);
  const closed = Boolean(
    poll.closedAt ||
      (poll.closesAt && poll.closesAt.getTime() <= Date.now()),
  );
  return {
    id: poll.id,
    question: poll.question,
    selectionMode: poll.selectionMode,
    closesAt: iso(poll.closesAt),
    closed,
    totalVotes: counts.reduce((a, b) => a + b, 0),
    myOptionIds,
    options: options.map((o, i) => ({
      id: o.id,
      label: o.label,
      votes: counts[i],
      percent: percents[i],
    })),
  };
}

export async function loadPollDto(
  client: DbLike,
  threadId: string,
  viewerId: string | null,
) {
  const poll = await client.discussionPoll.findUnique({
    where: { threadId },
    include: { options: true },
  });
  if (!poll) return null;
  const [grouped, mine] = await Promise.all([
    client.pollVote.groupBy({
      by: ["optionId"],
      where: { pollId: poll.id },
      _count: { _all: true },
    }),
    viewerId
      ? client.pollVote.findMany({
          where: { pollId: poll.id, userId: viewerId },
          select: { optionId: true },
        })
      : Promise.resolve([]),
  ]);
  return pollDto(
    poll,
    new Map(grouped.map((g) => [g.optionId, g._count._all])),
    mine.map((m) => m.optionId),
  );
}

// ---------------------------------------------------------------------------
// Viewer context
// ---------------------------------------------------------------------------

export interface ViewerContext {
  userId: string | null;
  /** Authors the viewer blocked (their content is hidden from the viewer). */
  blockedByMe: Set<string>;
  /** Authors who blocked the viewer (mentions/follows prevented both ways). */
  blockedMe: Set<string>;
  canModerate: boolean;
  canAnnounce: boolean;
  canReadAnalytics: boolean;
}

export async function viewerContext(
  user: { id: string; role?: string | null } | null | undefined,
): Promise<ViewerContext> {
  if (!user) {
    return {
      userId: null,
      blockedByMe: new Set(),
      blockedMe: new Set(),
      canModerate: false,
      canAnnounce: false,
      canReadAnalytics: false,
    };
  }
  const [blocks, actor] = await Promise.all([
    db.userBlock.findMany({
      where: { OR: [{ blockerId: user.id }, { blockedId: user.id }] },
      select: { blockerId: true, blockedId: true },
    }),
    loadAdminActor(user).catch(() => null),
  ]);
  const blockedByMe = new Set<string>();
  const blockedMe = new Set<string>();
  for (const b of blocks) {
    if (b.blockerId === user.id) blockedByMe.add(b.blockedId);
    else blockedMe.add(b.blockerId);
  }
  const has = (p: Permission) => (actor ? hasPermission(actor, p) : false);
  return {
    userId: user.id,
    blockedByMe,
    blockedMe,
    canModerate: has("community.moderate"),
    canAnnounce: has("community.announce"),
    canReadAnalytics: has("community.analytics.read"),
  };
}

/** Author ids whose content is excluded from the viewer's lists. */
export function excludedAuthorIds(ctx: ViewerContext): string[] {
  return [...ctx.blockedByMe, ...ctx.blockedMe];
}

export async function viewerThreadStates(
  userId: string | null,
  threadIds: string[],
): Promise<Map<string, ViewerThreadState>> {
  const states = new Map<string, ViewerThreadState>();
  for (const id of threadIds) states.set(id, { myVote: 0, bookmarked: false });
  if (!userId || threadIds.length === 0) return states;
  const [votes, bookmarks] = await Promise.all([
    db.threadVote.findMany({
      where: { userId, threadId: { in: threadIds } },
      select: { threadId: true, value: true },
    }),
    db.discussionBookmark.findMany({
      where: { userId, threadId: { in: threadIds } },
      select: { threadId: true },
    }),
  ]);
  for (const v of votes) states.get(v.threadId)!.myVote = v.value;
  for (const b of bookmarks) states.get(b.threadId)!.bookmarked = true;
  return states;
}

export async function cardsFor(
  threads: ThreadRow[],
  userId: string | null,
): Promise<ThreadCardDto[]> {
  const states = await viewerThreadStates(
    userId,
    threads.map((t) => t.id),
  );
  return threads.map((t) => threadCardDto(t, states.get(t.id)));
}

/**
 * Participation gate: a real (non-anonymous) account, no active B10
 * content restriction/suspension, no B04 profile restriction. Reading
 * public content stays open to guests.
 */
export async function assertCanParticipate(userId: string): Promise<void> {
  const [user, restrictions] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        isAnonymous: true,
        banned: true,
        banExpires: true,
        profile: { select: { restricted: true } },
      },
    }),
    activeRestrictions(userId),
  ]);
  if (!user) throw new ForbiddenError("ACCOUNT_REQUIRED", "Account not found.");
  if (user.isAnonymous) {
    throw new ForbiddenError(
      "ACCOUNT_REQUIRED",
      "Create a full account to participate in the community.",
    );
  }
  if (
    (user.banned && (!user.banExpires || user.banExpires.getTime() > Date.now())) ||
    restrictions.has("SUSPEND_TEMP") ||
    restrictions.has("SUSPEND_PERMANENT")
  ) {
    throw new ForbiddenError("USER_BANNED", "This account is suspended.");
  }
  if (restrictions.has("RESTRICT_CONTENT") || user.profile?.restricted) {
    throw new ConflictError(
      "ACCOUNT_RESTRICTED",
      "Your account is currently restricted from community participation.",
    );
  }
}

export async function assertNotBlockedPair(
  actorId: string,
  targetId: string,
  action: string,
): Promise<void> {
  const block = await db.userBlock.findFirst({
    where: {
      OR: [
        { blockerId: actorId, blockedId: targetId },
        { blockerId: targetId, blockedId: actorId },
      ],
    },
    select: { id: true },
  });
  if (block) {
    throw new ForbiddenError(
      "BLOCKED",
      `You cannot ${action} because of a block between these accounts.`,
    );
  }
}

// ---------------------------------------------------------------------------
// Reputation ledger (append-only, idempotent by sourceKey)
// ---------------------------------------------------------------------------

export async function applyReputation(
  tx: Tx,
  input: {
    userId: string;
    actorId: string | null;
    kind: string;
    points: number;
    sourceType: string;
    sourceId: string;
    sourceKey: string;
  },
): Promise<void> {
  if (input.points === 0) return; // create discussion / submit answer = 0
  await tx.communityReputationEvent.createMany({
    data: [input],
    skipDuplicates: true,
  });
}

export async function reputationOf(
  client: DbLike,
  userId: string,
): Promise<number> {
  const agg = await client.communityReputationEvent.aggregate({
    where: { userId },
    _sum: { points: true },
  });
  return agg._sum.points ?? 0;
}

// ---------------------------------------------------------------------------
// Notifications (B08 preference-gated, deduped) + realtime emit seam
// ---------------------------------------------------------------------------

export async function notifyCommunity(
  tx: Tx,
  input: {
    userId: string;
    type: string;
    text: string;
    href: string;
    dedupeKey: string;
  },
): Promise<void> {
  if (!(await shouldNotifyInApp(tx, input.userId, input.type))) return;
  await notify(tx, input.userId, input.type, input.text, input.href, input.dedupeKey);
}

/** Notify thread subscribers (level=all), excluding the actor + blocked. */
export async function notifySubscribers(
  tx: Tx,
  input: {
    threadId: string;
    actorId: string;
    type: string;
    text: string;
    href: string;
    dedupeSuffix: string;
    excludeUserIds?: string[];
    /** Post kind driving level filtering: all=any, answers=ANSWER only,
     *  mentions/none never receive subscription notifications. */
    postKind?: string;
  },
): Promise<string[]> {
  const levels =
    input.postKind === "ANSWER" ? ["all", "answers"] : ["all"];
  const subs = await tx.discussionSubscription.findMany({
    where: { threadId: input.threadId, level: { in: levels } },
    select: { userId: true },
    take: 500,
  });
  const exclude = new Set([input.actorId, ...(input.excludeUserIds ?? [])]);
  const recipients = subs.map((s) => s.userId).filter((id) => !exclude.has(id));
  for (const userId of recipients) {
    await notifyCommunity(tx, {
      userId,
      type: input.type,
      text: input.text,
      href: input.href,
      dedupeKey: `community:${input.dedupeSuffix}:${userId}`,
    });
  }
  return recipients;
}

/**
 * Realtime emit through the B07 broadcaster (per-user rooms only; there is
 * no global community room and no second socket server). Call AFTER the
 * transaction commits. Payloads carry ids only — clients refetch via REST.
 */
export function emitCommunity(
  userIds: string[],
  event: string,
  payload: Record<string, unknown>,
): void {
  for (const userId of [...new Set(userIds)].slice(0, 500)) {
    broadcastToUser(userId, event, payload);
  }
}

export const COMMUNITY_EVENTS = {
  threadUpdated: "community:thread-updated",
  postCreated: "community:post-created",
  pollUpdated: "community:poll-updated",
  notificationCreated: "notification:created",
} as const;

// ---------------------------------------------------------------------------
// Mentions + achievements
// ---------------------------------------------------------------------------

export async function recordMentions(
  tx: Tx,
  input: {
    threadId: string;
    postId: string | null;
    authorId: string;
    body: string;
    version: number;
    href: string;
    contextLabel: string;
  },
): Promise<string[]> {
  const handles = parseMentions(input.body);
  if (handles.length === 0) return [];
  const profiles = await tx.userProfile.findMany({
    where: { handle: { in: handles }, restricted: false },
    select: { userId: true, handle: true },
  });
  const notified: string[] = [];
  for (const profile of profiles) {
    if (profile.userId === input.authorId) continue;
    const block = await tx.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: input.authorId, blockedId: profile.userId },
          { blockerId: profile.userId, blockedId: input.authorId },
        ],
      },
      select: { id: true },
    });
    if (block) continue; // blocked pairs cannot mention each other
    const sourceKey = `mention:${input.postId ?? input.threadId}:v${input.version}:${profile.userId}`;
    const existing = await tx.discussionMention.findUnique({
      where: { sourceKey },
      select: { id: true },
    });
    if (existing) continue;
    await tx.discussionMention.create({
      data: {
        threadId: input.threadId,
        postId: input.postId,
        mentionedUserId: profile.userId,
        authorId: input.authorId,
        sourceKey,
      },
    });
    await notifyCommunity(tx, {
      userId: profile.userId,
      type: "community.mention",
      text: `You were mentioned in ${input.contextLabel}.`,
      href: input.href,
      dedupeKey: sourceKey,
    });
    notified.push(profile.userId);
  }
  return notified;
}

/** Record a B01 activity + evaluate achievements; notify on fresh unlocks. */
export async function recordCommunityActivity(
  tx: Tx,
  input: {
    userId: string;
    type:
      | "community_thread_created"
      | "community_answer_submitted"
      | "community_answer_accepted";
    entityId: string;
    title: string;
  },
): Promise<string[]> {
  await recordActivity(tx, {
    userId: input.userId,
    type: input.type,
    entityType: "discussion",
    entityId: input.entityId,
    title: input.title.slice(0, 200),
    idempotencyKey: `${input.type}:${input.entityId}`,
  });
  const fresh = await evaluateAchievements(tx, input.userId);
  for (const code of fresh) {
    await notifyCommunity(tx, {
      userId: input.userId,
      type: "community.achievement",
      text: `Achievement unlocked: ${code.replace(/_/g, " ")}.`,
      href: "/community",
      dedupeKey: `achievement:${input.userId}:${code}`,
    });
  }
  return fresh;
}

// ---------------------------------------------------------------------------
// Creation helpers
// ---------------------------------------------------------------------------

export async function uniqueThreadSlug(
  tx: Tx,
  title: string,
): Promise<string> {
  const base = slugifyTitle(title);
  const existing = await tx.discussionThread.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  if (!existing) return base;
  for (let i = 0; i < 5; i++) {
    const candidate = `${base.slice(0, 72)}-${randomBytes(3).toString("hex")}`;
    const clash = await tx.discussionThread.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!clash) return candidate;
  }
  throw new ConflictError("SLUG_CONFLICT", "Could not allocate a unique slug.");
}

export async function resolveCategory(tx: Tx, slug: string) {
  const category = await tx.discussionCategory.findUnique({
    where: { slug },
  });
  if (!category || category.status !== "active") {
    throw new ValidationError(
      "UNKNOWN_CATEGORY",
      `Unknown community category: ${slug}.`,
    );
  }
  return category;
}

export async function resolveTags(tx: Tx, slugs: string[]) {
  const unique = [...new Set(slugs)];
  if (unique.length === 0) return [];
  const tags = await tx.communityTag.findMany({
    where: { slug: { in: unique } },
  });
  const bySlug = new Map(tags.map((t) => [t.slug, t]));
  const missing = unique.filter((s) => !bySlug.has(s));
  if (missing.length > 0) {
    throw new ValidationError(
      "UNKNOWN_TAG",
      `Unknown community tag(s): ${missing.join(", ")}.`,
    );
  }
  return unique.map((s) => bySlug.get(s)!);
}

export function buildSearchText(input: {
  type: string;
  categoryName: string;
  categorySlug: string;
  tags: { slug: string; name: string }[];
}): string {
  return [
    input.type,
    input.categoryName,
    input.categorySlug,
    ...input.tags.flatMap((t) => [t.slug, t.name]),
  ].join(" ");
}
