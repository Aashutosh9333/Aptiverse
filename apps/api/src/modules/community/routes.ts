// B12 Community / Discussions API (P33 feed + P34 thread).
// Base /api/v1/community. Public reads (optionalAuth) expose published /
// archived, unrestricted content only; drafts are author-only and
// removed/deleted/restricted are author+moderator only (404 otherwise).
// Participation requires a full account and no active B10 content
// restriction. Reports reuse the B10 ContentReport queue; moderator
// actions need community.* permissions and are audited (B10 audit chain +
// DiscussionModerationEvent). Reputation rules live in core.ts — the
// ledger is a separate indicator from B01/B03/B04 and never merges.
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Router, type Request } from "express";
import express from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import {
  createRateLimiter,
  searchRateLimit,
  sensitiveRateLimit,
} from "../../middleware/rate-limit.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { parse, publicId } from "../admin/shared.js";
import { audit } from "../audit/core.js";
import {
  actorOf,
  hasPermission,
  requirePermission,
  withAdminActor,
  type Permission,
} from "../authorization/core.js";
import { safeText, slugSchema, validateAttachment } from "../help/core.js";
import { CATEGORY_PRIORITY } from "../moderation/taxonomy.js";
import { localMediaStorage, newStorageKey } from "../portfolio/media.js";
import {
  COMMUNITY_REPORT_REASONS,
  FEED_TABS,
  POLL_SELECTION_MODES,
  REPUTATION_POINTS,
  THREAD_TYPES,
  canPostToThread,
  canReadThread,
  decodeCursor,
  encodeCursor,
  isPollClosed,
  iso,
  normalizePostKind,
  normalizeSubscriptionLevel,
  pageLimit,
  summarize,
  voteTransitionPoints,
  type FeedTab,
} from "./core.js";
import {
  COMMUNITY_EVENTS,
  applyReputation,
  assertCanParticipate,
  assertNotBlockedPair,
  authorDto,
  buildPostTree,
  buildSearchText,
  cardsFor,
  emitCommunity,
  excludedAuthorIds,
  loadPollDto,
  notifyCommunity,
  notifySubscribers,
  postInclude,
  recordCommunityActivity,
  recordMentions,
  reputationOf,
  resolveCategory,
  resolveTags,
  threadDetailDto,
  threadInclude,
  uniqueThreadSlug,
  viewerContext,
  viewerThreadStates,
  type ThreadRow,
  type Tx,
  type ViewerContext,
} from "./service.js";

export const router = Router();
const B = "/api/v1/community";
const writeLimit = createRateLimiter({
  name: "community-write",
  windowMs: 15 * 60_000,
  max: 300,
});
const voteLimit = createRateLimiter({
  name: "community-vote",
  windowMs: 15 * 60_000,
  max: 600,
});
const rawUpload = express.raw({ type: () => true, limit: "6mb" });
const modGuard = (...perms: Permission[]) => [
  requireAuth,
  withAdminActor,
  requirePermission(...perms),
];

const threadTypeSchema = z.enum(THREAD_TYPES);
const codeSnippetSchema = z
  .object({
    language: z.string().min(1).max(40).regex(/^[a-z0-9#+.-]+$/i),
    code: z.string().min(1).max(50_000),
    filename: z.string().max(200).regex(/^[^/\\]+$/).optional(),
  })
  .strict();
const pollInputSchema = z
  .object({
    question: safeText(300).trim().min(3),
    options: z.array(safeText(200).trim().min(1)).min(2).max(10),
    selectionMode: z.enum(POLL_SELECTION_MODES).default("single"),
    closesAt: z.string().datetime().nullable().optional(),
  })
  .strict()
  .refine(
    (p) => new Set(p.options.map((o) => o.toLowerCase())).size === p.options.length,
    "Poll options must be unique.",
  )
  .refine(
    (p) => !p.closesAt || new Date(p.closesAt).getTime() > Date.now(),
    "Poll closesAt must be in the future.",
  );

function cursorOffset(raw: unknown): number {
  const offset = decodeCursor(
    typeof raw === "string" && raw ? raw : undefined,
  );
  if (offset === null) {
    throw new ValidationError("INVALID_CURSOR", "Invalid pagination cursor.");
  }
  return offset;
}

function publicWhere(ctx: ViewerContext): Prisma.DiscussionThreadWhereInput {
  const excluded = excludedAuthorIds(ctx);
  return {
    status: { in: ["published", "archived"] },
    restricted: false,
    // B14: cohort-private threads never enter public feeds/search.
    cohortId: null,
    ...(excluded.length ? { authorId: { notIn: excluded } } : {}),
  };
}

/** B14: active cohort members may read their cohort's threads. */
async function canReadLoadedThread(
  thread: { status: string; restricted: boolean; authorId: string; cohortId: string | null },
  ctx: ViewerContext,
): Promise<boolean> {
  if (canReadThread(thread, ctx.userId, ctx.canModerate)) return true;
  if (!thread.cohortId || !ctx.userId) return false;
  if (thread.status !== "published" && thread.status !== "archived") {
    return false;
  }
  const membership = await db.cohortMembership.findFirst({
    where: {
      cohortId: thread.cohortId, userId: ctx.userId, status: "ACTIVE",
    },
    select: { id: true },
  });
  return Boolean(membership);
}

async function loadThreadOr404(
  idOrSlug: string,
  ctx: ViewerContext,
): Promise<ThreadRow> {
  const thread = await db.discussionThread.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: threadInclude,
  });
  if (!thread || !(await canReadLoadedThread(thread, ctx))) {
    throw new NotFoundError("THREAD_NOT_FOUND", "Discussion not found.");
  }
  return thread as ThreadRow;
}

async function loadThreadByIdOr404(
  id: string,
  ctx: ViewerContext,
): Promise<ThreadRow> {
  const thread = await db.discussionThread.findUnique({
    where: { id },
    include: threadInclude,
  });
  if (!thread || !(await canReadLoadedThread(thread, ctx))) {
    throw new NotFoundError("THREAD_NOT_FOUND", "Discussion not found.");
  }
  return thread as ThreadRow;
}

async function detailFor(thread: ThreadRow, ctx: ViewerContext) {
  const [states, subscription, reputation, attachments] = await Promise.all([
    viewerThreadStates(ctx.userId, [thread.id]),
    ctx.userId
      ? db.discussionSubscription.findUnique({
          where: { threadId_userId: { threadId: thread.id, userId: ctx.userId } },
          select: { level: true },
        })
      : Promise.resolve(null),
    reputationOf(db, thread.authorId),
    db.discussionAttachment.findMany({
      where: { threadId: thread.id, status: "active" },
      orderBy: { createdAt: "asc" },
      select: { id: true, fileName: true, mimeType: true, sizeBytes: true, createdAt: true },
    }),
  ]);
  const isAuthor = ctx.userId === thread.authorId;
  return threadDetailDto(thread, states.get(thread.id)!, {
    subscribedLevel: subscription?.level ?? null,
    permissions: {
      canEdit: (isAuthor || ctx.canModerate) && thread.status !== "deleted",
      canDelete: isAuthor && thread.status !== "deleted",
      canAccept: isAuthor && thread.status === "published",
      canModerate: ctx.canModerate,
    },
    reputationOfAuthor: reputation,
    attachments: attachments.map((a) => ({
      ...a,
      createdAt: iso(a.createdAt),
      downloadUrl: `${B}/threads/${thread.id}/attachments/${a.id}`,
    })),
  });
}

/** FTS id lookup (parameterized; published/archived unrestricted only). */
async function ftsThreadIds(
  q: string,
  ctx: ViewerContext,
  limit = 1000,
): Promise<string[]> {
  const term = q.trim().toLowerCase();
  const like = `%${term}%`;
  const excluded = excludedAuthorIds(ctx);
  const rows = await db.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT t."id"
    FROM "DiscussionThread" t
    WHERE t."status" IN ('published', 'archived') AND t."restricted" = FALSE AND t."cohortId" IS NULL
      ${excluded.length ? Prisma.sql`AND t."authorId" NOT IN (${Prisma.join(excluded)})` : Prisma.empty}
      AND (t."searchVector" @@ websearch_to_tsquery('english', ${term})
           OR lower(t."title") LIKE ${like}
           OR similarity(t."title", ${term}) > 0.3)
    ORDER BY (CASE WHEN lower(t."title") = ${term} THEN 100
                   WHEN lower(t."title") LIKE ${`${term}%`} THEN 80
                   WHEN lower(t."title") LIKE ${like} THEN 60 ELSE 0 END
              + ts_rank(t."searchVector", websearch_to_tsquery('english', ${term})) * 40
              + similarity(t."title", ${term}) * 5) DESC,
             t."lastActivityAt" DESC
    LIMIT ${limit}`);
  return rows.map((r) => r.id);
}

async function categoriesWithCounts() {
  const [categories, counts] = await Promise.all([
    db.discussionCategory.findMany({
      where: { status: "active" },
      orderBy: [{ position: "asc" }, { name: "asc" }],
    }),
    db.discussionThread.groupBy({
      by: ["categoryId"],
      where: { status: { in: ["published", "archived"] }, restricted: false, cohortId: null },
      _count: { _all: true },
    }),
  ]);
  const byId = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  return categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    icon: c.icon,
    position: c.position,
    threadCount: byId.get(c.id) ?? 0,
  }));
}

// ---------- Public reads: categories / tags / overview ----------

router.get(`${B}/categories`, optionalAuth, asyncHandler(async (_req, res) => {
  res.json({ categories: await categoriesWithCounts() });
}));

router.get(`${B}/tags`, optionalAuth, asyncHandler(async (req, res) => {
  const q = parse(
    z.object({ q: z.string().trim().max(100).optional() }).passthrough(),
    req.query,
  );
  const tags = await db.communityTag.findMany({
    where: q.q
      ? {
          OR: [
            { slug: { contains: q.q.toLowerCase() } },
            { name: { contains: q.q, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: { name: "asc" },
    take: 100,
  });
  const [counts, follows] = await Promise.all([
    db.discussionThreadTag.groupBy({
      by: ["tagId"],
      where: {
        tagId: { in: tags.map((t) => t.id) },
        thread: { status: { in: ["published", "archived"] }, restricted: false, cohortId: null },
      },
      _count: { _all: true },
    }),
    req.user
      ? db.topicFollow.findMany({
          where: { userId: req.user.id, tagId: { in: tags.map((t) => t.id) } },
          select: { tagId: true },
        })
      : Promise.resolve([]),
  ]);
  const countBy = new Map(counts.map((c) => [c.tagId, c._count._all]));
  const followingIds = new Set(follows.map((f) => f.tagId));
  res.json({
    tags: tags.map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      description: t.description,
      threadCount: countBy.get(t.id) ?? 0,
      following: req.user ? followingIds.has(t.id) : undefined,
    })),
  });
}));

router.get(`${B}/overview`, optionalAuth, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const pub = publicWhere(ctx);
  const [
    threads, questions, answered, unanswered, acceptedAnswers, articles,
    contributorRows, trending, categories,
  ] = await Promise.all([
    db.discussionThread.count({ where: pub }),
    db.discussionThread.count({ where: { ...pub, type: "question" } }),
    db.discussionThread.count({
      where: {
        ...pub, type: "question",
        OR: [{ answerCount: { gt: 0 } }, { acceptedPostId: { not: null } }],
      },
    }),
    db.discussionThread.count({
      where: { ...pub, type: "question", answerCount: 0, acceptedPostId: null },
    }),
    db.discussionThread.count({ where: { ...pub, acceptedPostId: { not: null } } }),
    db.discussionThread.count({ where: { ...pub, type: "article" } }),
    db.$queryRaw<{ count: bigint }[]>(Prisma.sql`
      SELECT count(*)::bigint AS count FROM (
        SELECT DISTINCT "authorId" FROM "DiscussionThread"
        WHERE "status" IN ('published', 'archived') AND "restricted" = FALSE AND "cohortId" IS NULL
        UNION
        SELECT DISTINCT p."authorId" FROM "DiscussionPost" p
        JOIN "DiscussionThread" t ON t."id" = p."threadId"
        WHERE p."status" = 'published'
          AND t."status" IN ('published', 'archived') AND t."restricted" = FALSE AND t."cohortId" IS NULL
      ) contributors`),
    db.discussionThread.findMany({
      where: pub,
      orderBy: [{ pinned: "desc" }, { score: "desc" }, { lastActivityAt: "desc" }],
      take: 5,
      include: threadInclude,
    }),
    categoriesWithCounts(),
  ]);
  res.json({
    stats: {
      threads,
      questions,
      answered,
      unanswered,
      acceptedAnswers,
      articles,
      contributors: Number(contributorRows[0]?.count ?? 0),
    },
    trending: await cardsFor(trending as ThreadRow[], ctx.userId),
    categories,
  });
}));

// ---------- Feed / search ----------

router.get(`${B}/feed`, optionalAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const q = parse(
    z.object({
      tab: z.enum(FEED_TABS).default("latest"),
      category: slugSchema.optional(),
      type: threadTypeSchema.optional(),
      tag: slugSchema.optional(),
      q: z.string().trim().max(200).optional(),
    }).passthrough(),
    req.query,
  );
  const ctx = await viewerContext(req.user);
  const tab: FeedTab = q.tab;
  if ((tab === "following" || tab === "saved") && !ctx.userId) {
    throw new UnauthorizedError("UNAUTHORIZED", "Sign in to use this feed tab.");
  }
  const limit = pageLimit(req.query.limit);
  const offset = cursorOffset(req.query.cursor);
  const where: Prisma.DiscussionThreadWhereInput = { ...publicWhere(ctx) };
  if (q.category) where.category = { slug: q.category };
  if (q.type) where.type = q.type;
  if (q.tag) where.tags = { some: { tag: { slug: q.tag } } };
  if (q.q) where.id = { in: await ftsThreadIds(q.q, ctx) };

  let orderBy: Prisma.DiscussionThreadOrderByWithRelationInput[] = [
    { pinned: "desc" },
    { lastActivityAt: "desc" },
    { createdAt: "desc" },
  ];
  if (tab === "unanswered") {
    where.type = "question";
    where.answerCount = 0;
    where.acceptedPostId = null;
  } else if (tab === "trending") {
    const since = new Date(Date.now() - 7 * 24 * 3600_000);
    where.OR = [{ lastActivityAt: { gte: since } }, { pinned: true }];
    orderBy = [{ pinned: "desc" }, { score: "desc" }, { lastActivityAt: "desc" }];
  } else if (tab === "popular") {
    orderBy = [{ viewCount: "desc" }, { score: "desc" }, { lastActivityAt: "desc" }];
  } else if (tab === "saved") {
    where.bookmarks = { some: { userId: ctx.userId! } };
  } else if (tab === "following" || (tab === "recommended" && ctx.userId)) {
    const [tagFollows, userFollows] = await Promise.all([
      db.topicFollow.findMany({ where: { userId: ctx.userId! }, select: { tagId: true } }),
      db.developerFollow.findMany({
        where: { followerId: ctx.userId! },
        select: { followingId: true },
      }),
    ]);
    const tagIds = tagFollows.map((f) => f.tagId);
    const authorIds = userFollows
      .map((f) => f.followingId)
      .filter((id) => !excludedAuthorIds(ctx).includes(id));
    if (tab === "following") {
      where.AND = [
        {
          OR: [
            ...(authorIds.length ? [{ authorId: { in: authorIds } }] : []),
            ...(tagIds.length ? [{ tags: { some: { tagId: { in: tagIds } } } }] : []),
            { subscriptions: { some: { userId: ctx.userId!, level: { not: "none" } } } },
          ],
        },
      ];
    } else if (tagIds.length || authorIds.length) {
      where.AND = [
        {
          OR: [
            ...(authorIds.length ? [{ authorId: { in: authorIds } }] : []),
            ...(tagIds.length ? [{ tags: { some: { tagId: { in: tagIds } } } }] : []),
          ],
        },
      ];
      orderBy = [{ score: "desc" }, { lastActivityAt: "desc" }];
    } else {
      orderBy = [{ score: "desc" }, { lastActivityAt: "desc" }];
    }
  } else if (tab === "recommended") {
    orderBy = [{ score: "desc" }, { lastActivityAt: "desc" }];
  }

  const rows = await db.discussionThread.findMany({
    where,
    orderBy,
    skip: offset,
    take: limit + 1,
    include: threadInclude,
  });
  const page = rows.slice(0, limit) as ThreadRow[];
  res.json({
    threads: await cardsFor(page, ctx.userId),
    nextCursor: rows.length > limit ? encodeCursor(offset + limit) : null,
  });
}));

router.get(`${B}/search`, optionalAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const q = parse(
    z.object({
      q: z.string().trim().min(1).max(200),
      type: threadTypeSchema.optional(),
      tag: slugSchema.optional(),
      answered: z.enum(["true", "false"]).optional(),
    }).passthrough(),
    req.query,
  );
  const ctx = await viewerContext(req.user);
  const limit = pageLimit(req.query.limit);
  const offset = cursorOffset(req.query.cursor);
  const ids = await ftsThreadIds(q.q, ctx);
  const where: Prisma.DiscussionThreadWhereInput = {
    ...publicWhere(ctx),
    id: { in: ids },
    ...(q.type ? { type: q.type } : {}),
    ...(q.tag ? { tags: { some: { tag: { slug: q.tag } } } } : {}),
    ...(q.answered === "true"
      ? { OR: [{ answerCount: { gt: 0 } }, { acceptedPostId: { not: null } }] }
      : q.answered === "false"
        ? { answerCount: 0, acceptedPostId: null }
        : {}),
  };
  const rows = await db.discussionThread.findMany({ where, include: threadInclude });
  const rank = new Map(ids.map((id, i) => [id, i]));
  const ordered = (rows as ThreadRow[]).sort(
    (a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0),
  );
  const page = ordered.slice(offset, offset + limit);
  res.json({
    results: await cardsFor(page, ctx.userId),
    nextCursor:
      offset + limit < ordered.length ? encodeCursor(offset + limit) : null,
  });
}));

router.get(`${B}/search/suggestions`, optionalAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const q = parse(
    z.object({ q: z.string().trim().min(1).max(100) }).passthrough(),
    req.query,
  );
  const ctx = await viewerContext(req.user);
  const [threads, tags] = await Promise.all([
    db.discussionThread.findMany({
      where: {
        ...publicWhere(ctx),
        title: { contains: q.q, mode: "insensitive" },
      },
      orderBy: [{ score: "desc" }, { lastActivityAt: "desc" }],
      take: 6,
      select: { title: true },
    }),
    db.communityTag.findMany({
      where: {
        OR: [
          { slug: { contains: q.q.toLowerCase() } },
          { name: { contains: q.q, mode: "insensitive" } },
        ],
      },
      take: 4,
      select: { name: true },
    }),
  ]);
  const suggestions = [
    ...new Set([...threads.map((t) => t.title), ...tags.map((t) => t.name)]),
  ].slice(0, 8);
  res.json({ suggestions });
}));

// ---------- Threads: create / read / edit / lifecycle ----------

const createThreadSchema = z
  .object({
    type: threadTypeSchema,
    title: safeText(200).trim().min(3),
    body: safeText(50_000).trim().min(1),
    categorySlug: slugSchema,
    tagSlugs: z.array(slugSchema).max(5).default([]),
    codeSnippet: codeSnippetSchema.nullable().optional(),
    projectId: z.string().min(1).max(128).nullable().optional(),
    poll: pollInputSchema.nullable().optional(),
    draft: z.boolean().default(false),
  })
  .strict();

async function assertProjectLinkable(
  tx: Tx,
  projectId: string,
  authorId: string,
): Promise<void> {
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: { id: true, status: true, visibility: true, ownerId: true },
  });
  if (
    !project ||
    !(
      (project.status === "published" && project.visibility === "public") ||
      project.ownerId === authorId
    )
  ) {
    throw new ValidationError(
      "UNKNOWN_PROJECT",
      "Linked project not found or not visible to you.",
    );
  }
}

async function notifyFollowersOfNewThread(
  tx: Tx,
  thread: { id: string; slug: string; title: string; authorId: string },
  tagIds: string[],
): Promise<string[]> {
  const [userFollowers, tagFollowers, blocks] = await Promise.all([
    tx.developerFollow.findMany({
      where: { followingId: thread.authorId },
      select: { followerId: true },
      take: 500,
    }),
    tagIds.length
      ? tx.topicFollow.findMany({
          where: { tagId: { in: tagIds } },
          select: { userId: true },
          take: 500,
        })
      : Promise.resolve([]),
    tx.userBlock.findMany({
      where: { OR: [{ blockerId: thread.authorId }, { blockedId: thread.authorId }] },
      select: { blockerId: true, blockedId: true },
    }),
  ]);
  const blocked = new Set(
    blocks.map((b) => (b.blockerId === thread.authorId ? b.blockedId : b.blockerId)),
  );
  const recipients = [
    ...new Set([
      ...userFollowers.map((f) => f.followerId),
      ...tagFollowers.map((f) => f.userId),
    ]),
  ].filter((id) => id !== thread.authorId && !blocked.has(id));
  for (const userId of recipients) {
    await notifyCommunity(tx, {
      userId,
      type: "community.thread",
      text: `New discussion: ${thread.title.slice(0, 140)}`,
      href: `/community/${thread.slug}`,
      dedupeKey: `community:new-thread:${thread.id}:${userId}`,
    });
  }
  return recipients;
}

router.post(`${B}/threads`, requireAuth, writeLimit, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(createThreadSchema, req.body);
  const authorId = req.user!.id;
  await assertCanParticipate(authorId);
  const created = await db.$transaction(async (tx) => {
    const category = await resolveCategory(tx, body.categorySlug);
    const tags = await resolveTags(tx, body.tagSlugs);
    if (body.projectId) await assertProjectLinkable(tx, body.projectId, authorId);
    const slug = await uniqueThreadSlug(tx, body.title);
    const now = new Date();
    const thread = await tx.discussionThread.create({
      data: {
        slug,
        type: body.type,
        status: body.draft ? "draft" : "published",
        title: body.title,
        body: body.body,
        summary: summarize(body.body),
        categoryId: category.id,
        authorId,
        codeLanguage: body.codeSnippet?.language ?? null,
        codeSnippet: body.codeSnippet?.code ?? null,
        codeFilename: body.codeSnippet?.filename ?? null,
        projectId: body.projectId ?? null,
        searchText: buildSearchText({
          type: body.type,
          categoryName: category.name,
          categorySlug: category.slug,
          tags,
        }),
        publishedAt: body.draft ? null : now,
        lastActivityAt: now,
      },
    });
    if (tags.length) {
      await tx.discussionThreadTag.createMany({
        data: tags.map((tag, i) => ({ threadId: thread.id, tagId: tag.id, position: i })),
      });
    }
    await tx.discussionRevision.create({
      data: {
        threadId: thread.id,
        versionNumber: 1,
        title: body.title,
        body: body.body,
        editedById: authorId,
        editReason: body.draft ? "Draft created" : "Created",
      },
    });
    await tx.discussionSubscription.create({
      data: { threadId: thread.id, userId: authorId, level: "all" },
    });
    if (body.poll) {
      const poll = await tx.discussionPoll.create({
        data: {
          threadId: thread.id,
          question: body.poll.question,
          selectionMode: body.poll.selectionMode,
          closesAt: body.poll.closesAt ? new Date(body.poll.closesAt) : null,
          createdById: authorId,
        },
      });
      await tx.pollOption.createMany({
        data: body.poll.options.map((label, i) => ({
          pollId: poll.id,
          label,
          position: i,
        })),
      });
    }
    let recipients: string[] = [];
    if (!body.draft) {
      // Creating a discussion earns 0 reputation (exact rule): activity is
      // recorded for B01 achievements only, no reputation event exists.
      await recordCommunityActivity(tx, {
        userId: authorId,
        type: "community_thread_created",
        entityId: thread.id,
        title: body.title,
      });
      recipients = await notifyFollowersOfNewThread(
        tx,
        thread,
        tags.map((t) => t.id),
      );
      const mentioned = await recordMentions(tx, {
        threadId: thread.id,
        postId: null,
        authorId,
        body: body.body,
        version: 1,
        href: `/community/${thread.slug}`,
        contextLabel: `the discussion "${body.title.slice(0, 80)}"`,
      });
      recipients = [...recipients, ...mentioned];
    }
    return { thread, recipients };
  });
  const ctx = await viewerContext(req.user);
  const row = await loadThreadByIdOr404(created.thread.id, ctx);
  emitCommunity(created.recipients, COMMUNITY_EVENTS.notificationCreated, {
    threadId: row.id,
  });
  res.status(201).json({ thread: await detailFor(row, ctx) });
}));

router.get(`${B}/threads/:idOrSlug`, optionalAuth, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadOr404(String(req.params.idOrSlug), ctx);
  // Aggregate view counting for publicly readable threads only.
  if (thread.status === "published" || thread.status === "archived") {
    if (!thread.restricted) {
      const day = new Date();
      day.setUTCHours(0, 0, 0, 0);
      await Promise.all([
        db.discussionThread.update({
          where: { id: thread.id },
          data: { viewCount: { increment: 1 } },
        }),
        db.discussionViewDaily.upsert({
          where: { threadId_day: { threadId: thread.id, day } },
          update: { views: { increment: 1 } },
          create: { threadId: thread.id, day, views: 1 },
        }),
      ]).catch(() => {});
      thread.viewCount += 1;
    }
  }
  const [posts, poll, relatedRows] = await Promise.all([
    db.discussionPost.findMany({
      where: { threadId: thread.id },
      orderBy: { createdAt: "asc" },
      take: 500,
      include: postInclude,
    }),
    loadPollDto(db, thread.id, ctx.userId),
    db.discussionThread.findMany({
      where: {
        ...publicWhere(ctx),
        id: { not: thread.id },
        OR: [
          { categoryId: thread.categoryId },
          ...(thread.tags.length
            ? [{ tags: { some: { tagId: { in: thread.tags.map((t) => t.tagId) } } } }]
            : []),
        ],
      },
      orderBy: [{ score: "desc" }, { lastActivityAt: "desc" }],
      take: 5,
      include: threadInclude,
    }),
  ]);
  const myVotes = new Map<string, number>();
  if (ctx.userId && posts.length) {
    const votes = await db.postVote.findMany({
      where: { userId: ctx.userId, postId: { in: posts.map((p) => p.id) } },
      select: { postId: true, value: true },
    });
    for (const v of votes) myVotes.set(v.postId, v.value);
  }
  res.json({
    thread: await detailFor(thread, ctx),
    posts: buildPostTree(posts, {
      acceptedPostId: thread.acceptedPostId,
      myVotes,
      blockedAuthorIds: new Set(excludedAuthorIds(ctx)),
      viewerId: ctx.userId,
      canModerate: ctx.canModerate,
    }),
    poll,
    related: await cardsFor(relatedRows as ThreadRow[], ctx.userId),
  });
}));

const patchThreadSchema = z
  .object({
    title: safeText(200).trim().min(3).optional(),
    body: safeText(50_000).trim().min(1).optional(),
    categorySlug: slugSchema.optional(),
    tagSlugs: z.array(slugSchema).max(5).optional(),
    codeSnippet: codeSnippetSchema.nullable().optional(),
    editReason: safeText(500).trim().default(""),
  })
  .strict();

router.patch(`${B}/threads/:id`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const body = parse(patchThreadSchema, req.body);
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  const isAuthor = ctx.userId === thread.authorId;
  if (!isAuthor && !ctx.canModerate) {
    throw new ForbiddenError("FORBIDDEN", "Only the author or a moderator can edit this discussion.");
  }
  if (thread.status === "deleted" || thread.status === "removed") {
    throw new ConflictError("THREAD_NOT_EDITABLE", "This discussion can no longer be edited.");
  }
  if (thread.locked && !ctx.canModerate) {
    throw new ConflictError("THREAD_LOCKED", "This discussion is locked.");
  }
  await assertCanParticipate(ctx.userId!);
  await db.$transaction(async (tx) => {
    const category = body.categorySlug
      ? await resolveCategory(tx, body.categorySlug)
      : await tx.discussionCategory.findUniqueOrThrow({ where: { id: thread.categoryId } });
    const tags = body.tagSlugs
      ? await resolveTags(tx, body.tagSlugs)
      : await tx.communityTag.findMany({
          where: { id: { in: thread.tags.map((t) => t.tagId) } },
        });
    const nextVersion = thread.version + 1;
    await tx.discussionThread.update({
      where: { id: thread.id },
      data: {
        title: body.title ?? thread.title,
        body: body.body ?? thread.body,
        summary: summarize(body.body ?? thread.body),
        categoryId: category.id,
        ...(body.codeSnippet !== undefined
          ? {
              codeLanguage: body.codeSnippet?.language ?? null,
              codeSnippet: body.codeSnippet?.code ?? null,
              codeFilename: body.codeSnippet?.filename ?? null,
            }
          : {}),
        searchText: buildSearchText({
          type: thread.type,
          categoryName: category.name,
          categorySlug: category.slug,
          tags,
        }),
        version: nextVersion,
        editedAt: new Date(),
      },
    });
    if (body.tagSlugs) {
      await tx.discussionThreadTag.deleteMany({ where: { threadId: thread.id } });
      if (tags.length) {
        await tx.discussionThreadTag.createMany({
          data: tags.map((tag, i) => ({ threadId: thread.id, tagId: tag.id, position: i })),
        });
      }
    }
    await tx.discussionRevision.create({
      data: {
        threadId: thread.id,
        versionNumber: nextVersion,
        title: body.title ?? thread.title,
        body: body.body ?? thread.body,
        editedById: ctx.userId!,
        editReason: body.editReason,
      },
    });
    if (thread.status === "published" && body.body) {
      await recordMentions(tx, {
        threadId: thread.id,
        postId: null,
        authorId: ctx.userId!,
        body: body.body,
        version: nextVersion,
        href: `/community/${thread.slug}`,
        contextLabel: `the discussion "${(body.title ?? thread.title).slice(0, 80)}"`,
      });
    }
  });
  const row = await loadThreadByIdOr404(thread.id, ctx);
  res.json({ thread: await detailFor(row, ctx) });
}));

router.post(`${B}/threads/:id/publish`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (ctx.userId !== thread.authorId) {
    throw new ForbiddenError("FORBIDDEN", "Only the author can publish this draft.");
  }
  if (thread.status !== "draft") {
    throw new ConflictError("NOT_DRAFT", "Only a draft can be published.");
  }
  await assertCanParticipate(ctx.userId!);
  const recipients = await db.$transaction(async (tx) => {
    const now = new Date();
    await tx.discussionThread.update({
      where: { id: thread.id },
      data: { status: "published", publishedAt: now, lastActivityAt: now },
    });
    await recordCommunityActivity(tx, {
      userId: thread.authorId,
      type: "community_thread_created",
      entityId: thread.id,
      title: thread.title,
    });
    const followers = await notifyFollowersOfNewThread(
      tx,
      thread,
      thread.tags.map((t) => t.tagId),
    );
    const mentioned = await recordMentions(tx, {
      threadId: thread.id,
      postId: null,
      authorId: thread.authorId,
      body: thread.body,
      version: thread.version,
      href: `/community/${thread.slug}`,
      contextLabel: `the discussion "${thread.title.slice(0, 80)}"`,
    });
    return [...followers, ...mentioned];
  });
  emitCommunity(recipients, COMMUNITY_EVENTS.notificationCreated, { threadId: thread.id });
  const row = await loadThreadByIdOr404(thread.id, ctx);
  res.json({ thread: await detailFor(row, ctx) });
}));

router.post(`${B}/threads/:id/archive`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (ctx.userId !== thread.authorId && !ctx.canModerate) {
    throw new ForbiddenError("FORBIDDEN", "Only the author or a moderator can archive this discussion.");
  }
  if (thread.status !== "published") {
    throw new ConflictError("NOT_PUBLISHED", "Only a published discussion can be archived.");
  }
  await db.discussionThread.update({
    where: { id: thread.id },
    data: { status: "archived", archivedAt: new Date() },
  });
  const row = await loadThreadByIdOr404(thread.id, ctx);
  res.json({ thread: await detailFor(row, ctx) });
}));

router.delete(`${B}/threads/:id`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (ctx.userId !== thread.authorId) {
    throw new ForbiddenError("FORBIDDEN", "Only the author can delete this discussion.");
  }
  if (thread.status === "deleted") {
    res.json({ deleted: true, id: thread.id });
    return;
  }
  if (thread.status === "removed") {
    throw new ConflictError("THREAD_REMOVED", "A moderator-removed discussion cannot be deleted by the author.");
  }
  await db.discussionThread.update({
    where: { id: thread.id },
    data: { status: "deleted", deletedAt: new Date(), pinned: false, announcement: false },
  });
  res.json({ deleted: true, id: thread.id });
}));

router.get(`${B}/threads/:id/history`, optionalAuth, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  const revisions = await db.discussionRevision.findMany({
    where: { threadId: thread.id },
    orderBy: { versionNumber: "asc" },
    take: 200,
    include: { editedBy: { select: { id: true, name: true } } },
  });
  res.json({
    revisions: revisions.map((r) => ({
      versionNumber: r.versionNumber,
      title: r.title,
      body: r.body,
      editedBy: { id: r.editedBy.id, name: r.editedBy.name },
      editReason: r.editReason,
      createdAt: iso(r.createdAt),
    })),
  });
}));

// ---------- Posts (answers + nested comments) ----------

const createPostSchema = z
  .object({
    body: safeText(20_000).trim().min(1),
    parentPostId: z.string().min(1).max(128).nullable().optional(),
    // Case-insensitive; "reply" maps to COMMENT (frontend vocabulary).
    kind: z
      .string()
      .max(20)
      .transform((v, ctx) => {
        const normalized = normalizePostKind(v);
        if (!normalized) {
          ctx.addIssue({ code: "custom", message: "kind must be answer, comment or reply" });
          return z.NEVER;
        }
        return normalized;
      })
      .optional(),
  })
  .strict();

async function postDtoFor(postId: string, ctx: ViewerContext) {
  const post = await db.discussionPost.findUniqueOrThrow({
    where: { id: postId },
    include: postInclude,
  });
  const thread = await db.discussionThread.findUniqueOrThrow({
    where: { id: post.threadId },
    select: { acceptedPostId: true },
  });
  const [dto] = buildPostTree([post], {
    acceptedPostId: thread.acceptedPostId,
    myVotes: new Map(),
    blockedAuthorIds: new Set(),
    viewerId: ctx.userId,
    canModerate: ctx.canModerate,
  });
  return dto;
}

router.post(`${B}/threads/:id/posts`, requireAuth, writeLimit, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(createPostSchema, req.body);
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (!canPostToThread(thread)) {
    throw new ConflictError(
      thread.locked ? "THREAD_LOCKED" : "THREAD_NOT_OPEN",
      thread.locked
        ? "This discussion is locked."
        : "This discussion is not open for new posts.",
    );
  }
  await assertCanParticipate(ctx.userId!);
  const kind =
    body.kind ??
    (body.parentPostId ? "COMMENT" : thread.type === "question" ? "ANSWER" : "COMMENT");
  if (kind === "ANSWER" && body.parentPostId) {
    throw new ValidationError("ANSWER_MUST_BE_TOP_LEVEL", "Answers cannot be nested; use a comment for replies.");
  }
  const created = await db.$transaction(async (tx) => {
    let parent: { id: string; authorId: string; status: string; threadId: string } | null = null;
    if (body.parentPostId) {
      parent = await tx.discussionPost.findUnique({
        where: { id: body.parentPostId },
        select: { id: true, authorId: true, status: true, threadId: true },
      });
      if (!parent || parent.threadId !== thread.id) {
        throw new ValidationError("PARENT_NOT_IN_THREAD", "Parent post does not belong to this discussion.");
      }
      if (parent.status !== "published") {
        throw new ConflictError("PARENT_REMOVED", "You cannot reply to a removed post.");
      }
    }
    const post = await tx.discussionPost.create({
      data: {
        threadId: thread.id,
        parentPostId: body.parentPostId ?? null,
        authorId: ctx.userId!,
        kind,
        body: body.body,
      },
    });
    await tx.discussionThread.update({
      where: { id: thread.id },
      data: {
        lastActivityAt: new Date(),
        ...(kind === "ANSWER"
          ? { answerCount: { increment: 1 } }
          : { commentCount: { increment: 1 } }),
      },
    });
    // Submitting an answer earns 0 reputation (exact rule): B01 activity
    // for achievements only, no reputation event.
    if (kind === "ANSWER") {
      await recordCommunityActivity(tx, {
        userId: ctx.userId!,
        type: "community_answer_submitted",
        entityId: post.id,
        title: thread.title,
      });
    }
    const href = `/community/${thread.slug}`;
    const directRecipients: string[] = [];
    if (parent && parent.authorId !== ctx.userId) {
      await notifyCommunity(tx, {
        userId: parent.authorId,
        type: "community.reply",
        text: `New reply in "${thread.title.slice(0, 100)}".`,
        href,
        dedupeKey: `community:reply:${post.id}:${parent.authorId}`,
      });
      directRecipients.push(parent.authorId);
    }
    if (thread.authorId !== ctx.userId && thread.authorId !== parent?.authorId) {
      const sub = await tx.discussionSubscription.findUnique({
        where: { threadId_userId: { threadId: thread.id, userId: thread.authorId } },
        select: { level: true },
      });
      if (
        sub?.level !== "none" &&
        sub?.level !== "mentions" &&
        !(sub?.level === "answers" && kind !== "ANSWER")
      ) {
        await notifyCommunity(tx, {
          userId: thread.authorId,
          type: kind === "ANSWER" ? "community.answer" : "community.reply",
          text:
            kind === "ANSWER"
              ? `New answer to "${thread.title.slice(0, 100)}".`
              : `New comment on "${thread.title.slice(0, 100)}".`,
          href,
          dedupeKey: `community:post:${post.id}:${thread.authorId}`,
        });
        directRecipients.push(thread.authorId);
      }
    }
    const subscribers = await notifySubscribers(tx, {
      threadId: thread.id,
      actorId: ctx.userId!,
      type: "community.subscription",
      text: `New ${kind === "ANSWER" ? "answer" : "comment"} in "${thread.title.slice(0, 100)}".`,
      href,
      dedupeSuffix: `post:${post.id}`,
      excludeUserIds: directRecipients,
      postKind: kind,
    });
    const mentioned = await recordMentions(tx, {
      threadId: thread.id,
      postId: post.id,
      authorId: ctx.userId!,
      body: body.body,
      version: 1,
      href,
      contextLabel: `the discussion "${thread.title.slice(0, 80)}"`,
    });
    return { post, recipients: [...directRecipients, ...subscribers, ...mentioned] };
  });
  emitCommunity(created.recipients, COMMUNITY_EVENTS.postCreated, {
    threadId: thread.id,
    postId: created.post.id,
  });
  emitCommunity(created.recipients, COMMUNITY_EVENTS.notificationCreated, {
    threadId: thread.id,
  });
  res.status(201).json({ post: await postDtoFor(created.post.id, ctx) });
}));

router.get(`${B}/threads/:id/posts`, optionalAuth, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  const limit = pageLimit(req.query.limit);
  const offset = cursorOffset(req.query.cursor);
  const posts = await db.discussionPost.findMany({
    where: { threadId: thread.id },
    orderBy: { createdAt: "asc" },
    take: 500,
    include: postInclude,
  });
  const myVotes = new Map<string, number>();
  if (ctx.userId && posts.length) {
    const votes = await db.postVote.findMany({
      where: { userId: ctx.userId, postId: { in: posts.map((p) => p.id) } },
      select: { postId: true, value: true },
    });
    for (const v of votes) myVotes.set(v.postId, v.value);
  }
  const roots = buildPostTree(posts, {
    acceptedPostId: thread.acceptedPostId,
    myVotes,
    blockedAuthorIds: new Set(excludedAuthorIds(ctx)),
    viewerId: ctx.userId,
    canModerate: ctx.canModerate,
  });
  res.json({
    posts: roots.slice(offset, offset + limit),
    nextCursor: offset + limit < roots.length ? encodeCursor(offset + limit) : null,
  });
}));

router.patch(`${B}/posts/:id`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const body = parse(
    z.object({
      body: safeText(20_000).trim().min(1),
      editReason: safeText(500).trim().default(""),
    }).strict(),
    req.body,
  );
  const ctx = await viewerContext(req.user);
  const post = await db.discussionPost.findUnique({
    where: { id: String(req.params.id) },
    include: { thread: { select: { id: true, slug: true, title: true, locked: true, status: true } } },
  });
  if (!post || post.status !== "published") {
    throw new NotFoundError("POST_NOT_FOUND", "Post not found.");
  }
  if (post.authorId !== ctx.userId) {
    throw new ForbiddenError("FORBIDDEN", "Only the author can edit this post.");
  }
  if (post.thread.locked) {
    throw new ConflictError("THREAD_LOCKED", "This discussion is locked.");
  }
  await assertCanParticipate(ctx.userId!);
  await db.$transaction(async (tx) => {
    const nextVersion = post.version + 1;
    await tx.discussionPost.update({
      where: { id: post.id },
      data: { body: body.body, version: nextVersion, editedAt: new Date() },
    });
    await tx.discussionPostRevision.create({
      data: {
        postId: post.id,
        versionNumber: nextVersion,
        body: body.body,
        editedById: ctx.userId!,
        editReason: body.editReason,
      },
    });
    await recordMentions(tx, {
      threadId: post.threadId,
      postId: post.id,
      authorId: ctx.userId!,
      body: body.body,
      version: nextVersion,
      href: `/community/${post.thread.slug}`,
      contextLabel: `the discussion "${post.thread.title.slice(0, 80)}"`,
    });
  });
  res.json({ post: await postDtoFor(post.id, ctx) });
}));

/** Clear an accepted pointer + reverse its +10 (accepted removed = -10). */
async function clearAccepted(
  tx: Tx,
  thread: { id: string; acceptedPostId: string | null; authorId: string },
  actorId: string,
): Promise<void> {
  if (!thread.acceptedPostId) return;
  const accepted = await tx.discussionPost.findUnique({
    where: { id: thread.acceptedPostId },
    select: { id: true, authorId: true },
  });
  const history = await tx.acceptedAnswerHistory.create({
    data: {
      threadId: thread.id,
      postId: null,
      previousPostId: thread.acceptedPostId,
      action: "cleared",
      actorId,
    },
  });
  await tx.discussionThread.update({
    where: { id: thread.id },
    data: { acceptedPostId: null },
  });
  if (accepted && accepted.authorId !== thread.authorId) {
    await applyReputation(tx, {
      userId: accepted.authorId,
      actorId,
      kind: "accepted_removed",
      points: REPUTATION_POINTS.acceptedRemoved,
      sourceType: "accepted_answer",
      sourceId: accepted.id,
      sourceKey: `accepted:${history.id}:removed`,
    });
  }
}

router.delete(`${B}/posts/:id`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const post = await db.discussionPost.findUnique({
    where: { id: String(req.params.id) },
    include: { thread: { select: { id: true, authorId: true, acceptedPostId: true } } },
  });
  if (!post) throw new NotFoundError("POST_NOT_FOUND", "Post not found.");
  if (post.authorId !== ctx.userId) {
    throw new ForbiddenError("FORBIDDEN", "Only the author can delete this post.");
  }
  if (post.status === "deleted") {
    res.json({ post: await postDtoFor(post.id, ctx) });
    return;
  }
  if (post.status === "removed") {
    throw new ConflictError("POST_REMOVED", "A moderator-removed post cannot be deleted by the author.");
  }
  await db.$transaction(async (tx) => {
    if (post.thread.acceptedPostId === post.id) {
      await clearAccepted(tx, post.thread, ctx.userId!);
    }
    await tx.discussionPost.update({
      where: { id: post.id },
      data: { status: "deleted", body: "", deletedAt: new Date() },
    });
    await tx.discussionThread.update({
      where: { id: post.threadId },
      data:
        post.kind === "ANSWER"
          ? { answerCount: { decrement: 1 } }
          : { commentCount: { decrement: 1 } },
    });
  });
  res.json({ post: await postDtoFor(post.id, ctx) });
}));

// ---------- Votes (self-vote refused; reputation transitions exact) ----------

const voteSchema = z.object({ value: z.union([z.literal(1), z.literal(-1)]) }).strict();

async function applyVoteTransition(
  tx: Tx,
  input: {
    targetType: "thread" | "post";
    targetId: string;
    recipientId: string;
    actorId: string;
    voteId: string;
    voteVersion: number;
    from: number;
    to: number;
  },
): Promise<void> {
  const points = voteTransitionPoints(input.from, input.to);
  if (points === 0) return;
  const kind =
    input.to === 1
      ? "upvote_received"
      : input.to === -1
        ? "downvote_received"
        : input.from === 1
          ? "upvote_removed"
          : "downvote_removed";
  await applyReputation(tx, {
    userId: input.recipientId,
    actorId: input.actorId,
    kind,
    points,
    sourceType: input.targetType === "thread" ? "thread_vote" : "post_vote",
    sourceId: input.targetId,
    sourceKey: `vote:${input.voteId}:v${input.voteVersion}:${input.from}->${input.to}`,
  });
}

router.put(`${B}/threads/:id/vote`, requireAuth, voteLimit, asyncHandler(async (req, res) => {
  const body = parse(voteSchema, req.body);
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (thread.status !== "published" && thread.status !== "archived") {
    throw new ConflictError("THREAD_NOT_OPEN", "This discussion cannot be voted on.");
  }
  if (thread.authorId === ctx.userId) {
    throw new ForbiddenError("SELF_VOTE", "Self-voting is not allowed.");
  }
  await assertCanParticipate(ctx.userId!);
  const result = await db.$transaction(async (tx) => {
    const existing = await tx.threadVote.findUnique({
      where: { threadId_userId: { threadId: thread.id, userId: ctx.userId! } },
    });
    if (existing?.value === body.value) {
      const fresh = await tx.discussionThread.findUniqueOrThrow({
        where: { id: thread.id },
        select: { score: true },
      });
      return { score: fresh.score, myVote: body.value };
    }
    const from = existing?.value ?? 0;
    const vote = existing
      ? await tx.threadVote.update({
          where: { id: existing.id },
          data: { value: body.value, version: { increment: 1 } },
        })
      : await tx.threadVote.create({
          data: { threadId: thread.id, userId: ctx.userId!, value: body.value },
        });
    const updated = await tx.discussionThread.update({
      where: { id: thread.id },
      data: { score: { increment: body.value - from } },
      select: { score: true },
    });
    await applyVoteTransition(tx, {
      targetType: "thread",
      targetId: thread.id,
      recipientId: thread.authorId,
      actorId: ctx.userId!,
      voteId: vote.id,
      voteVersion: vote.version,
      from,
      to: body.value,
    });
    return { score: updated.score, myVote: body.value };
  });
  res.json(result);
}));

router.delete(`${B}/threads/:id/vote`, requireAuth, voteLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  const result = await db.$transaction(async (tx) => {
    const existing = await tx.threadVote.findUnique({
      where: { threadId_userId: { threadId: thread.id, userId: ctx.userId! } },
    });
    if (!existing) {
      const fresh = await tx.discussionThread.findUniqueOrThrow({
        where: { id: thread.id },
        select: { score: true },
      });
      return { score: fresh.score, myVote: 0 };
    }
    await tx.threadVote.delete({ where: { id: existing.id } });
    const updated = await tx.discussionThread.update({
      where: { id: thread.id },
      data: { score: { increment: -existing.value } },
      select: { score: true },
    });
    await applyVoteTransition(tx, {
      targetType: "thread",
      targetId: thread.id,
      recipientId: thread.authorId,
      actorId: ctx.userId!,
      voteId: existing.id,
      voteVersion: existing.version + 1,
      from: existing.value,
      to: 0,
    });
    return { score: updated.score, myVote: 0 };
  });
  res.json(result);
}));

async function loadPostForVote(id: string) {
  const post = await db.discussionPost.findUnique({
    where: { id },
    include: {
      thread: { select: { id: true, status: true, restricted: true, authorId: true } },
    },
  });
  if (!post || post.status !== "published") {
    throw new NotFoundError("POST_NOT_FOUND", "Post not found.");
  }
  if (post.thread.status !== "published" && post.thread.status !== "archived") {
    throw new ConflictError("THREAD_NOT_OPEN", "This discussion cannot be voted on.");
  }
  return post;
}

router.put(`${B}/posts/:id/vote`, requireAuth, voteLimit, asyncHandler(async (req, res) => {
  const body = parse(voteSchema, req.body);
  const ctx = await viewerContext(req.user);
  const post = await loadPostForVote(String(req.params.id));
  if (post.authorId === ctx.userId) {
    throw new ForbiddenError("SELF_VOTE", "Self-voting is not allowed.");
  }
  await assertCanParticipate(ctx.userId!);
  const result = await db.$transaction(async (tx) => {
    const existing = await tx.postVote.findUnique({
      where: { postId_userId: { postId: post.id, userId: ctx.userId! } },
    });
    if (existing?.value === body.value) {
      const fresh = await tx.discussionPost.findUniqueOrThrow({
        where: { id: post.id },
        select: { score: true },
      });
      return { score: fresh.score, myVote: body.value };
    }
    const from = existing?.value ?? 0;
    const vote = existing
      ? await tx.postVote.update({
          where: { id: existing.id },
          data: { value: body.value, version: { increment: 1 } },
        })
      : await tx.postVote.create({
          data: { postId: post.id, userId: ctx.userId!, value: body.value },
        });
    const updated = await tx.discussionPost.update({
      where: { id: post.id },
      data: { score: { increment: body.value - from } },
      select: { score: true },
    });
    await applyVoteTransition(tx, {
      targetType: "post",
      targetId: post.id,
      recipientId: post.authorId,
      actorId: ctx.userId!,
      voteId: vote.id,
      voteVersion: vote.version,
      from,
      to: body.value,
    });
    return { score: updated.score, myVote: body.value };
  });
  res.json(result);
}));

router.delete(`${B}/posts/:id/vote`, requireAuth, voteLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const post = await loadPostForVote(String(req.params.id));
  const result = await db.$transaction(async (tx) => {
    const existing = await tx.postVote.findUnique({
      where: { postId_userId: { postId: post.id, userId: ctx.userId! } },
    });
    if (!existing) {
      const fresh = await tx.discussionPost.findUniqueOrThrow({
        where: { id: post.id },
        select: { score: true },
      });
      return { score: fresh.score, myVote: 0 };
    }
    await tx.postVote.delete({ where: { id: existing.id } });
    const updated = await tx.discussionPost.update({
      where: { id: post.id },
      data: { score: { increment: -existing.value } },
      select: { score: true },
    });
    await applyVoteTransition(tx, {
      targetType: "post",
      targetId: post.id,
      recipientId: post.authorId,
      actorId: ctx.userId!,
      voteId: existing.id,
      voteVersion: existing.version + 1,
      from: existing.value,
      to: 0,
    });
    return { score: updated.score, myVote: 0 };
  });
  res.json(result);
}));

// ---------- Accepted answer (at most one; same-thread ANSWER only) ----------

router.put(`${B}/threads/:id/accepted-answer`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const body = parse(
    z.object({ postId: z.string().min(1).max(128) }).strict(),
    req.body,
  );
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (ctx.userId !== thread.authorId) {
    throw new ForbiddenError("FORBIDDEN", "Only the discussion author can accept an answer.");
  }
  if (thread.status !== "published") {
    throw new ConflictError("THREAD_NOT_OPEN", "Answers can only be accepted on a published discussion.");
  }
  if (thread.acceptedPostId === body.postId) {
    res.json({ acceptedPostId: body.postId });
    return;
  }
  const recipients = await db.$transaction(async (tx) => {
    const post = await tx.discussionPost.findUnique({
      where: { id: body.postId },
      select: { id: true, threadId: true, kind: true, status: true, authorId: true },
    });
    if (!post || post.threadId !== thread.id) {
      throw new ValidationError("ANSWER_NOT_IN_THREAD", "Accepted answer must belong to this discussion.");
    }
    if (post.kind !== "ANSWER" || post.status !== "published") {
      throw new ValidationError("NOT_AN_ANSWER", "Only a published answer can be accepted.");
    }
    // Replacing an accepted answer reverses the previous +10 first.
    await clearAccepted(tx, thread, ctx.userId!);
    const history = await tx.acceptedAnswerHistory.create({
      data: {
        threadId: thread.id,
        postId: post.id,
        previousPostId: thread.acceptedPostId,
        action: "accepted",
        actorId: ctx.userId!,
      },
    });
    await tx.discussionThread.update({
      where: { id: thread.id },
      data: { acceptedPostId: post.id, lastActivityAt: new Date() },
    });
    const out: string[] = [];
    if (post.authorId !== thread.authorId) {
      // Accepted by another = +10. Self-acceptance earns 0 (no event).
      await applyReputation(tx, {
        userId: post.authorId,
        actorId: ctx.userId!,
        kind: "accepted_answer",
        points: REPUTATION_POINTS.acceptedAnswer,
        sourceType: "accepted_answer",
        sourceId: post.id,
        sourceKey: `accepted:${history.id}`,
      });
      await recordCommunityActivity(tx, {
        userId: post.authorId,
        type: "community_answer_accepted",
        entityId: post.id,
        title: thread.title,
      });
      await notifyCommunity(tx, {
        userId: post.authorId,
        type: "community.accepted",
        text: `Your answer was accepted in "${thread.title.slice(0, 100)}".`,
        href: `/community/${thread.slug}`,
        dedupeKey: `community:accepted:${history.id}:${post.authorId}`,
      });
      out.push(post.authorId);
    }
    return out;
  });
  emitCommunity(recipients, COMMUNITY_EVENTS.notificationCreated, { threadId: thread.id });
  res.json({ acceptedPostId: body.postId });
}));

router.delete(`${B}/threads/:id/accepted-answer`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (ctx.userId !== thread.authorId) {
    throw new ForbiddenError("FORBIDDEN", "Only the discussion author can remove the accepted answer.");
  }
  await db.$transaction(async (tx) => {
    await clearAccepted(tx, thread, ctx.userId!);
  });
  res.json({ acceptedPostId: null });
}));

// ---------- Polls (attachable feature, not a mode) ----------

router.get(`${B}/threads/:id/poll`, optionalAuth, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  res.json({ poll: await loadPollDto(db, thread.id, ctx.userId) });
}));

router.put(`${B}/polls/:pollId/vote`, requireAuth, voteLimit, asyncHandler(async (req, res) => {
  const body = parse(
    z.object({
      optionIds: z.array(z.string().min(1).max(128)).min(1).max(10),
    }).strict(),
    req.body,
  );
  const ctx = await viewerContext(req.user);
  await assertCanParticipate(ctx.userId!);
  const poll = await db.discussionPoll.findUnique({
    where: { id: String(req.params.pollId) },
    include: { options: true, thread: { select: { id: true, status: true, restricted: true } } },
  });
  if (!poll || poll.thread.status !== "published" || poll.thread.restricted) {
    throw new NotFoundError("POLL_NOT_FOUND", "Poll not found.");
  }
  if (isPollClosed(poll)) {
    throw new ConflictError("POLL_CLOSED", "This poll is closed.");
  }
  const optionIds = [...new Set(body.optionIds)];
  const valid = new Set(poll.options.map((o) => o.id));
  if (optionIds.some((id) => !valid.has(id))) {
    throw new ValidationError("UNKNOWN_POLL_OPTION", "One or more poll options do not belong to this poll.");
  }
  if (poll.selectionMode === "single" && optionIds.length !== 1) {
    throw new ValidationError("SINGLE_SELECTION", "This poll allows exactly one option.");
  }
  await db.$transaction(async (tx) => {
    await tx.pollVote.deleteMany({ where: { pollId: poll.id, userId: ctx.userId! } });
    await tx.pollVote.createMany({
      data: optionIds.map((optionId) => ({
        pollId: poll.id,
        optionId,
        userId: ctx.userId!,
      })),
      skipDuplicates: true,
    });
  });
  emitCommunity([ctx.userId!], COMMUNITY_EVENTS.pollUpdated, {
    threadId: poll.threadId,
    pollId: poll.id,
  });
  res.json({ poll: await loadPollDto(db, poll.threadId, ctx.userId) });
}));

router.post(`${B}/polls/:pollId/close`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const poll = await db.discussionPoll.findUnique({
    where: { id: String(req.params.pollId) },
    include: { thread: { select: { id: true, authorId: true } } },
  });
  if (!poll) throw new NotFoundError("POLL_NOT_FOUND", "Poll not found.");
  if (ctx.userId !== poll.thread.authorId && !ctx.canModerate) {
    throw new ForbiddenError("FORBIDDEN", "Only the discussion author or a moderator can close this poll.");
  }
  if (!poll.closedAt) {
    await db.discussionPoll.update({
      where: { id: poll.id },
      data: { closedAt: new Date() },
    });
  }
  res.json({ poll: await loadPollDto(db, poll.threadId, ctx.userId) });
}));

// ---------- Bookmarks / subscriptions / follows / me ----------

router.post(`${B}/threads/:id/bookmark`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  await db.discussionBookmark.upsert({
    where: { threadId_userId: { threadId: thread.id, userId: ctx.userId! } },
    update: {},
    create: { threadId: thread.id, userId: ctx.userId! },
  });
  res.json({ bookmarked: true });
}));

router.delete(`${B}/threads/:id/bookmark`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  await db.discussionBookmark.deleteMany({
    where: { threadId: String(req.params.id), userId: ctx.userId! },
  });
  res.json({ bookmarked: false });
}));

router.post(`${B}/threads/:id/subscription`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const body = parse(
    z.object({
      // Frontend vocabulary all|answers|mentions (+ aliases) mapped to the
      // stored enum; "none" remains the explicit mute.
      level: z
        .string()
        .max(30)
        .transform((v, ctx) => {
          const normalized = normalizeSubscriptionLevel(v);
          if (!normalized) {
            ctx.addIssue({
              code: "custom",
              message: "level must be all, answers, mentions or none",
            });
            return z.NEVER;
          }
          return normalized;
        })
        .default("all"),
    }).strict(),
    req.body ?? {},
  );
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  const row = await db.discussionSubscription.upsert({
    where: { threadId_userId: { threadId: thread.id, userId: ctx.userId! } },
    update: { level: body.level },
    create: { threadId: thread.id, userId: ctx.userId!, level: body.level },
  });
  res.json({ level: row.level });
}));

router.delete(`${B}/threads/:id/subscription`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  await db.discussionSubscription.deleteMany({
    where: { threadId: String(req.params.id), userId: ctx.userId! },
  });
  res.json({ level: null });
}));

router.post(`${B}/tags/:slug/follow`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const tag = await db.communityTag.findUnique({ where: { slug: String(req.params.slug) } });
  if (!tag) throw new NotFoundError("TAG_NOT_FOUND", "Tag not found.");
  await assertCanParticipate(req.user!.id);
  await db.topicFollow.upsert({
    where: { tagId_userId: { tagId: tag.id, userId: req.user!.id } },
    update: {},
    create: { tagId: tag.id, userId: req.user!.id },
  });
  res.json({ following: true });
}));

router.delete(`${B}/tags/:slug/follow`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const tag = await db.communityTag.findUnique({
    where: { slug: String(req.params.slug) },
    select: { id: true },
  });
  if (tag) {
    await db.topicFollow.deleteMany({ where: { tagId: tag.id, userId: req.user!.id } });
  }
  res.json({ following: false });
}));

async function loadFollowableUser(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, isAnonymous: true, banned: true,
      profile: { select: { handle: true, displayName: true, visibility: true, restricted: true } },
    },
  });
  if (!user || user.isAnonymous || user.banned || user.profile?.restricted) {
    throw new NotFoundError("USER_NOT_FOUND", "User not found.");
  }
  return user;
}

router.post(`${B}/users/:userId/follow`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  const targetId = String(req.params.userId);
  if (targetId === req.user!.id) {
    throw new ValidationError("SELF_FOLLOW", "You cannot follow yourself.");
  }
  await loadFollowableUser(targetId);
  await assertCanParticipate(req.user!.id);
  await assertNotBlockedPair(req.user!.id, targetId, "follow this user");
  await db.developerFollow.upsert({
    where: {
      followerId_followingId: { followerId: req.user!.id, followingId: targetId },
    },
    update: {},
    create: { followerId: req.user!.id, followingId: targetId },
  });
  res.json({ following: true });
}));

router.delete(`${B}/users/:userId/follow`, requireAuth, writeLimit, asyncHandler(async (req, res) => {
  await db.developerFollow.deleteMany({
    where: { followerId: req.user!.id, followingId: String(req.params.userId) },
  });
  res.json({ following: false });
}));

router.get(`${B}/me/following`, requireAuth, asyncHandler(async (req, res) => {
  const [tagFollows, userFollows] = await Promise.all([
    db.topicFollow.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "asc" },
      include: { tag: { select: { slug: true, name: true } } },
    }),
    db.developerFollow.findMany({
      where: { followerId: req.user!.id },
      orderBy: { createdAt: "asc" },
      include: {
        following: {
          select: {
            id: true, name: true,
            profile: { select: { handle: true, displayName: true, visibility: true, restricted: true } },
          },
        },
      },
    }),
  ]);
  res.json({
    tags: tagFollows.map((f) => f.tag),
    users: userFollows.map((f) => authorDto(f.following)),
  });
}));

router.get(`${B}/me/bookmarks`, requireAuth, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const rows = await db.discussionThread.findMany({
    where: {
      ...publicWhere(ctx),
      bookmarks: { some: { userId: ctx.userId! } },
    },
    orderBy: { lastActivityAt: "desc" },
    take: 100,
    include: threadInclude,
  });
  res.json({ threads: await cardsFor(rows as ThreadRow[], ctx.userId) });
}));

async function communityStatsFor(userId: string) {
  const [reputation, discussions, answers, acceptedAnswers, achievements] =
    await Promise.all([
      reputationOf(db, userId),
      db.discussionThread.count({
        where: {
          authorId: userId,
          status: { in: ["published", "archived"] },
          restricted: false,
          cohortId: null,
        },
      }),
      db.discussionPost.count({
        where: { authorId: userId, kind: "ANSWER", status: "published" },
      }),
      db.discussionThread.count({
        where: {
          acceptedPost: { authorId: userId },
          status: { in: ["published", "archived"] },
          cohortId: null,
        },
      }),
      db.userAchievement.findMany({
        where: { userId },
        orderBy: { earnedAt: "asc" },
        select: { code: true },
      }),
    ]);
  return {
    reputation,
    discussions,
    answers,
    acceptedAnswers,
    achievements: achievements.length,
    achievementCodes: achievements.map((a) => a.code),
  };
}

router.get(`${B}/me/stats`, requireAuth, asyncHandler(async (req, res) => {
  res.json(await communityStatsFor(req.user!.id));
}));

router.get(`${B}/users/:userId/contributions`, optionalAuth, asyncHandler(async (req, res) => {
  const userId = String(req.params.userId);
  const user = await loadFollowableUser(userId);
  const ctx = await viewerContext(req.user);
  const [stats, privacy, following, recent] = await Promise.all([
    communityStatsFor(userId),
    db.privacyPreference.findUnique({
      where: { userId },
      select: { activityVisibility: true },
    }),
    ctx.userId
      ? db.developerFollow.findUnique({
          where: {
            followerId_followingId: { followerId: ctx.userId, followingId: userId },
          },
          select: { id: true },
        })
      : Promise.resolve(null),
    db.discussionThread.findMany({
      where: { ...publicWhere(ctx), authorId: userId },
      orderBy: { lastActivityAt: "desc" },
      take: 10,
      include: threadInclude,
    }),
  ]);
  const hideRecent =
    privacy?.activityVisibility === "private" && ctx.userId !== userId;
  res.json({
    user: authorDto(user),
    ...stats,
    following: Boolean(following),
    recentThreads: hideRecent
      ? []
      : await cardsFor(recent as ThreadRow[], ctx.userId),
  });
}));

router.get(`${B}/mentions/suggestions`, requireAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const q = parse(
    z.object({ q: z.string().trim().max(100).default("") }).passthrough(),
    req.query,
  );
  const ctx = await viewerContext(req.user);
  const excluded = [...excludedAuthorIds(ctx), ctx.userId!];
  const profiles = await db.userProfile.findMany({
    where: {
      handle: { not: null },
      restricted: false,
      userId: { notIn: excluded },
      user: { isAnonymous: false, banned: false },
      ...(q.q
        ? {
            OR: [
              { handle: { contains: q.q.toLowerCase().replace(/^@/, "") } },
              { displayName: { contains: q.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: { handle: "asc" },
    take: 8,
    include: { user: { select: { id: true, name: true } } },
  });
  res.json({
    users: profiles.map((p) => ({
      id: p.userId,
      name: p.displayName || p.user.name,
      handle: p.handle,
    })),
  });
}));

// ---------- Reports (reuse the B10 queue) ----------

const reportSchema = z
  .object({
    reason: z.enum(COMMUNITY_REPORT_REASONS),
    description: safeText(4000).trim().default(""),
  })
  .strict();

async function createCommunityReport(
  reporterId: string,
  targetType: "discussion_thread" | "discussion_post",
  targetId: string,
  subjectUserId: string,
  reason: (typeof COMMUNITY_REPORT_REASONS)[number],
  description: string,
) {
  if (subjectUserId === reporterId) {
    throw new ValidationError("SELF_REPORT", "You cannot report your own content.");
  }
  const day = new Date().toISOString().slice(0, 10);
  const dedupeKey = createHash("sha256")
    .update(`${reporterId}:${targetType}:${targetId}:${reason}:${day}`)
    .digest("hex");
  try {
    const report = await db.contentReport.create({
      data: {
        publicId: publicId("RPT"),
        reporterId,
        targetType,
        ...(targetType === "discussion_thread"
          ? { targetThreadId: targetId }
          : { targetPostId: targetId }),
        targetUserId: subjectUserId,
        category: reason,
        details: description,
        priority: CATEGORY_PRIORITY[reason],
        dedupeKey,
      },
    });
    return { reportId: report.id, publicId: report.publicId, duplicate: false };
  } catch (err) {
    if (isUniqueViolation(err)) {
      const existing = await db.contentReport.findUnique({ where: { dedupeKey } });
      return {
        reportId: existing?.id ?? null,
        publicId: existing?.publicId ?? null,
        duplicate: true,
      };
    }
    throw err;
  }
}

router.post(`${B}/threads/:id/report`, requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reportSchema, req.body);
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (thread.status !== "published" && thread.status !== "archived") {
    throw new NotFoundError("THREAD_NOT_FOUND", "Discussion not found.");
  }
  const result = await createCommunityReport(
    ctx.userId!, "discussion_thread", thread.id, thread.authorId,
    body.reason, body.description,
  );
  res.status(result.duplicate ? 200 : 201).json(result);
}));

router.post(`${B}/posts/:id/report`, requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reportSchema, req.body);
  const post = await db.discussionPost.findUnique({
    where: { id: String(req.params.id) },
    select: { id: true, authorId: true, status: true },
  });
  if (!post || post.status !== "published") {
    throw new NotFoundError("POST_NOT_FOUND", "Post not found.");
  }
  const result = await createCommunityReport(
    req.user!.id, "discussion_post", post.id, post.authorId,
    body.reason, body.description,
  );
  res.status(result.duplicate ? 200 : 201).json(result);
}));

// ---------- Attachments (B04 local storage adapter seam) ----------

router.post(`${B}/threads/:id/attachments`, requireAuth, writeLimit, sensitiveRateLimit, rawUpload, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  if (ctx.userId !== thread.authorId) {
    throw new ForbiddenError("FORBIDDEN", "Only the discussion author can add attachments.");
  }
  if (thread.status === "deleted" || thread.status === "removed") {
    throw new ConflictError("THREAD_NOT_OPEN", "Attachments cannot be added to this discussion.");
  }
  await assertCanParticipate(ctx.userId!);
  const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const name = String(req.headers["x-file-name"] ?? "attachment");
  const validated = validateAttachment(name, bytes);
  const count = await db.discussionAttachment.count({
    where: { threadId: thread.id, status: "active" },
  });
  if (count >= 10) {
    throw new ConflictError("ATTACHMENT_LIMIT", "A discussion can hold at most 10 attachments.");
  }
  const storageKey = newStorageKey(validated.extension);
  await localMediaStorage.put(storageKey, bytes);
  try {
    const row = await db.discussionAttachment.create({
      data: {
        threadId: thread.id,
        uploaderId: ctx.userId!,
        fileName: validated.fileName,
        mimeType: validated.mimeType,
        sizeBytes: bytes.length,
        storageKey,
        sha256: validated.sha256,
      },
    });
    res.status(201).json({
      attachment: {
        id: row.id,
        fileName: row.fileName,
        mimeType: row.mimeType,
        sizeBytes: row.sizeBytes,
        downloadUrl: `${B}/threads/${thread.id}/attachments/${row.id}`,
      },
    });
  } catch (err) {
    await localMediaStorage.delete(storageKey).catch(() => {});
    throw err;
  }
}));

router.get(`${B}/threads/:id/attachments/:attachmentId`, optionalAuth, asyncHandler(async (req, res) => {
  const ctx = await viewerContext(req.user);
  const thread = await loadThreadByIdOr404(String(req.params.id), ctx);
  const attachment = await db.discussionAttachment.findUnique({
    where: { id: String(req.params.attachmentId) },
  });
  if (!attachment || attachment.threadId !== thread.id || attachment.status !== "active") {
    throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }
  const bytes = await localMediaStorage.get(attachment.storageKey);
  if (!bytes) throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment file is unavailable.");
  res.setHeader("Content-Type", attachment.mimeType);
  res.setHeader("Content-Disposition", `attachment; filename="${attachment.fileName}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(bytes);
}));

// ---------- Moderator actions (community.* permissions, audited) ----------

const modBodySchema = z
  .object({
    reason: safeText(2000).trim().default(""),
    announcement: z.boolean().optional(),
  })
  .strict();

async function moderateThread(
  req: Request,
  action: "pin" | "unpin" | "lock" | "unlock" | "restrict" | "remove" | "restore",
) {
  const body = parse(modBodySchema, req.body ?? {});
  const actor = actorOf(req);
  const ctx = await viewerContext(req.user);
  const thread = await db.discussionThread.findUnique({
    where: { id: String(req.params.id) },
    include: threadInclude,
  });
  if (!thread) throw new NotFoundError("THREAD_NOT_FOUND", "Discussion not found.");
  if (action === "pin" && body.announcement && !hasPermission(actor, "community.announce")) {
    throw new ForbiddenError(
      "ADMIN_FORBIDDEN",
      "Announcements require the community.announce permission.",
    );
  }
  const before = {
    status: thread.status, pinned: thread.pinned,
    announcement: thread.announcement, locked: thread.locked,
    restricted: thread.restricted,
  };
  const data: Prisma.DiscussionThreadUpdateInput = {};
  switch (action) {
    case "pin":
      if (thread.status !== "published") {
        throw new ConflictError("NOT_PUBLISHED", "Only a published discussion can be pinned.");
      }
      data.pinned = true;
      if (body.announcement !== undefined) data.announcement = body.announcement;
      break;
    case "unpin":
      data.pinned = false;
      data.announcement = false;
      break;
    case "lock":
      data.locked = true;
      break;
    case "unlock":
      data.locked = false;
      break;
    case "restrict":
      data.restricted = true;
      break;
    case "remove":
      if (thread.status === "removed") break;
      data.status = "removed";
      data.removedAt = new Date();
      data.removedById = actor.userId;
      data.removalReason = body.reason || null;
      data.pinned = false;
      data.announcement = false;
      break;
    case "restore":
      if (thread.status === "removed") {
        data.status = thread.publishedAt ? "published" : "draft";
        data.removedAt = null;
        data.removedById = null;
        data.removalReason = null;
      }
      data.restricted = false;
      break;
  }
  await db.$transaction(async (tx) => {
    if (action === "remove" && thread.acceptedPostId) {
      // Removing the thread removes its accepted answer: -10 reversal.
      await clearAccepted(tx, thread, actor.userId);
    }
    await tx.discussionThread.update({ where: { id: thread.id }, data });
    await tx.discussionModerationEvent.create({
      data: {
        threadId: thread.id,
        action,
        reason: body.reason,
        actorId: actor.userId,
      },
    });
    await audit(tx, {
      actorId: actor.userId,
      actorRole: actor.roles[0] ?? null,
      action: `community.thread.${action}`,
      targetType: "discussion_thread",
      targetId: thread.id,
      reason: body.reason || null,
      before,
      after: data as Record<string, unknown>,
      requestId: req.requestId,
      ip: req.ip,
    });
    if (["remove", "restrict", "lock", "restore"].includes(action)) {
      await notifyCommunity(tx, {
        userId: thread.authorId,
        type: "community.moderation",
        text:
          action === "restore"
            ? `Your discussion "${thread.title.slice(0, 100)}" was restored by a moderator.`
            : `A moderator applied "${action}" to your discussion "${thread.title.slice(0, 100)}".`,
        href: `/community/${thread.slug}`,
        dedupeKey: `community:moderation:${thread.id}:${action}:${Date.now()}`,
      });
    }
  });
  const row = await db.discussionThread.findUniqueOrThrow({
    where: { id: thread.id },
    include: threadInclude,
  });
  return detailFor(row as ThreadRow, ctx);
}

for (const action of ["pin", "unpin", "lock", "unlock", "restrict", "remove", "restore"] as const) {
  router.post(
    `${B}/threads/:id/${action}`,
    ...modGuard("community.moderate"),
    asyncHandler(async (req, res) => {
      res.json({ thread: await moderateThread(req, action) });
    }),
  );
}

async function moderatePost(req: Request, action: "remove" | "restore") {
  const body = parse(
    z.object({ reason: safeText(2000).trim().min(action === "remove" ? 3 : 0).default("") }).strict(),
    req.body ?? {},
  );
  const actor = actorOf(req);
  const ctx = await viewerContext(req.user);
  const post = await db.discussionPost.findUnique({
    where: { id: String(req.params.id) },
    include: { thread: { select: { id: true, authorId: true, acceptedPostId: true, slug: true, title: true } } },
  });
  if (!post) throw new NotFoundError("POST_NOT_FOUND", "Post not found.");
  await db.$transaction(async (tx) => {
    if (action === "remove" && post.status === "published") {
      if (post.thread.acceptedPostId === post.id) {
        await clearAccepted(tx, post.thread, actor.userId);
      }
      await tx.discussionPost.update({
        where: { id: post.id },
        data: {
          status: "removed",
          removedAt: new Date(),
          removedById: actor.userId,
          removalReason: body.reason,
        },
      });
      await tx.discussionThread.update({
        where: { id: post.threadId },
        data:
          post.kind === "ANSWER"
            ? { answerCount: { decrement: 1 } }
            : { commentCount: { decrement: 1 } },
      });
    }
    if (action === "restore" && post.status === "removed") {
      await tx.discussionPost.update({
        where: { id: post.id },
        data: { status: "published", removedAt: null, removedById: null, removalReason: null },
      });
      await tx.discussionThread.update({
        where: { id: post.threadId },
        data:
          post.kind === "ANSWER"
            ? { answerCount: { increment: 1 } }
            : { commentCount: { increment: 1 } },
      });
    }
    await tx.discussionModerationEvent.create({
      data: {
        threadId: post.threadId,
        postId: post.id,
        action: `post_${action}`,
        reason: body.reason,
        actorId: actor.userId,
      },
    });
    await audit(tx, {
      actorId: actor.userId,
      actorRole: actor.roles[0] ?? null,
      action: `community.post.${action}`,
      targetType: "discussion_post",
      targetId: post.id,
      reason: body.reason || null,
      before: { status: post.status },
      after: { status: action === "remove" ? "removed" : "published" },
      requestId: req.requestId,
      ip: req.ip,
    });
    await notifyCommunity(tx, {
      userId: post.authorId,
      type: "community.moderation",
      text:
        action === "remove"
          ? `A moderator removed your post in "${post.thread.title.slice(0, 100)}".`
          : `A moderator restored your post in "${post.thread.title.slice(0, 100)}".`,
      href: `/community/${post.thread.slug}`,
      dedupeKey: `community:moderation:post:${post.id}:${action}:${Date.now()}`,
    });
  });
  return postDtoFor(post.id, ctx);
}

router.post(`${B}/posts/:id/remove`, ...modGuard("community.moderate"), asyncHandler(async (req, res) => {
  res.json({ post: await moderatePost(req, "remove") });
}));
router.post(`${B}/posts/:id/restore`, ...modGuard("community.moderate"), asyncHandler(async (req, res) => {
  res.json({ post: await moderatePost(req, "restore") });
}));

// ---------- Admin analytics (aggregate only) ----------

router.get(`${B}/admin/analytics`, ...modGuard("community.analytics.read"), asyncHandler(async (_req, res) => {
  const since30 = new Date(Date.now() - 30 * 24 * 3600_000);
  const [
    byType, byStatus, posts, answers, threadVotes, postVotes, polls,
    bookmarks, tagFollows, developerFollows, openReports, reputation,
    threads30, posts30, topTags, topCategories,
  ] = await Promise.all([
    db.discussionThread.groupBy({ by: ["type"], _count: { _all: true } }),
    db.discussionThread.groupBy({ by: ["status"], _count: { _all: true } }),
    db.discussionPost.count({ where: { status: "published" } }),
    db.discussionPost.count({ where: { status: "published", kind: "ANSWER" } }),
    db.threadVote.count(),
    db.postVote.count(),
    db.discussionPoll.count(),
    db.discussionBookmark.count(),
    db.topicFollow.count(),
    db.developerFollow.count(),
    db.contentReport.count({
      where: {
        targetType: { in: ["discussion_thread", "discussion_post"] },
        status: { in: ["open", "triaged", "linked"] },
      },
    }),
    db.communityReputationEvent.aggregate({ _sum: { points: true }, _count: { _all: true } }),
    db.discussionThread.count({ where: { createdAt: { gte: since30 } } }),
    db.discussionPost.count({ where: { createdAt: { gte: since30 } } }),
    db.discussionThreadTag.groupBy({
      by: ["tagId"],
      _count: { _all: true },
      orderBy: { _count: { tagId: "desc" } },
      take: 10,
    }),
    db.discussionThread.groupBy({
      by: ["categoryId"],
      _count: { _all: true },
      orderBy: { _count: { categoryId: "desc" } },
      take: 13,
    }),
  ]);
  const [tagRows, categoryRows] = await Promise.all([
    db.communityTag.findMany({ where: { id: { in: topTags.map((t) => t.tagId) } } }),
    db.discussionCategory.findMany({
      where: { id: { in: topCategories.map((c) => c.categoryId) } },
    }),
  ]);
  const tagById = new Map(tagRows.map((t) => [t.id, t]));
  const categoryById = new Map(categoryRows.map((c) => [c.id, c]));
  res.json({
    analytics: {
      threadsByType: Object.fromEntries(byType.map((r) => [r.type, r._count._all])),
      threadsByStatus: Object.fromEntries(byStatus.map((r) => [r.status, r._count._all])),
      posts,
      answers,
      votes: threadVotes + postVotes,
      polls,
      bookmarks,
      tagFollows,
      developerFollows,
      openCommunityReports: openReports,
      reputationEvents: reputation._count._all,
      reputationPointsIssued: reputation._sum.points ?? 0,
      last30Days: { threads: threads30, posts: posts30 },
      topTags: topTags.map((t) => ({
        slug: tagById.get(t.tagId)?.slug ?? t.tagId,
        name: tagById.get(t.tagId)?.name ?? t.tagId,
        threadCount: t._count._all,
      })),
      topCategories: topCategories.map((c) => ({
        slug: categoryById.get(c.categoryId)?.slug ?? c.categoryId,
        name: categoryById.get(c.categoryId)?.name ?? c.categoryId,
        threadCount: c._count._all,
      })),
      definitions:
        "Aggregates over real community rows only. Community reputation is a separate indicator from learning progress (B01), verified skill evidence (B03) and portfolio (B04); it never affects verified skill indicators.",
    },
  });
}));
