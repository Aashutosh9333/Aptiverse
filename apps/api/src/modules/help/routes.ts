// B11 Help / Knowledge Base API. Public reads expose PUBLISHED content
// only (guest-safe DTOs, cacheable); drafts live in version rows and are
// visible only with admin.help.read. Authoring needs admin.help.write
// (Support = Authorized: explicit grant, not role-implied); publishing
// needs admin.help.publish (Admin = Authorized likewise). Every admin
// write is audited in the same transaction.
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { createRateLimiter, sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import { parse } from "../admin/shared.js";
import { audit } from "../audit/core.js";
import {
  actorOf, requirePermission, withAdminActor, type Permission,
} from "../authorization/core.js";
import {
  blocksSchema, blocksToText, compareBlocks, iso, pageMeta, pageParams,
  readingMinutes, safeText, slugifyTitle, slugSchema,
} from "./core.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];
const feedbackRateLimit = createRateLimiter({ name: "help-feedback", windowMs: 15 * 60_000, max: 30 });
const searchRateLimit = createRateLimiter({ name: "help-search", windowMs: 60_000, max: 120 });

function publicCache(res: { setHeader: (k: string, v: string) => void }, req: { user?: unknown }) {
  if (!req.user) res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
}

type ArticleRow = Awaited<ReturnType<typeof db.helpArticle.findFirstOrThrow>> & {
  category: { slug: string; title: string };
  author: { name: string } | null;
  tags: { tag: { slug: string; name: string } }[];
};
const articleInclude = {
  category: { select: { slug: true, title: true } },
  author: { select: { name: true } },
  tags: { include: { tag: { select: { slug: true, name: true } } } },
} as const;

function publicArticleDto(a: ArticleRow, withBody = false) {
  return {
    id: a.id, slug: a.slug, title: a.title, summary: a.summary,
    category: a.category, tags: a.tags.map((t) => t.tag),
    featured: a.featured, readingMinutes: a.readingMinutes,
    author: a.author?.name ?? "Aptiverse team",
    version: a.publishedVersion,
    publishedAt: iso(a.publishedAt), updatedAt: iso(a.updatedAt),
    ...(withBody ? { body: a.body } : {}),
  };
}
function adminArticleDto(a: ArticleRow & { versions?: unknown[] }) {
  return {
    ...publicArticleDto(a, true),
    status: a.status, categoryId: a.categoryId, sortOrder: a.sortOrder,
    archivedAt: iso(a.archivedAt), rowVersion: a.version,
    ...(a.versions ? { versions: a.versions } : {}),
  };
}
function versionDto(v: {
  id: string; versionNumber: number; status: string; title: string; summary: string;
  body: unknown; categoryId: string | null; tagSlugs: unknown; changeSummary: string;
  baseVersionNumber: number; publishedAt: Date | null; createdAt: Date; updatedAt: Date;
  author?: { name: string } | null; publishedBy?: { name: string } | null;
}, withBody = false) {
  return {
    id: v.id, versionNumber: v.versionNumber, status: v.status,
    title: v.title, summary: v.summary, categoryId: v.categoryId,
    tagSlugs: v.tagSlugs, changeSummary: v.changeSummary,
    baseVersionNumber: v.baseVersionNumber,
    author: v.author?.name ?? null, publishedBy: v.publishedBy?.name ?? null,
    publishedAt: iso(v.publishedAt), createdAt: iso(v.createdAt), updatedAt: iso(v.updatedAt),
    ...(withBody ? { body: v.body } : {}),
  };
}

// ---------- Public: overview / categories / articles / FAQ ----------
router.get("/api/v1/help/overview", optionalAuth, asyncHandler(async (req, res) => {
  publicCache(res, req);
  const since = new Date(Date.now() - 30 * 24 * 3600_000);
  const [categories, counts, featured, recent, faqs, viewRows] = await Promise.all([
    db.helpCategory.findMany({
      where: { status: "active", parentId: null },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    }),
    db.helpArticle.groupBy({
      by: ["categoryId"], where: { status: "PUBLISHED" }, _count: { _all: true },
    }),
    db.helpArticle.findMany({
      where: { status: "PUBLISHED", featured: true },
      orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }], take: 6, include: articleInclude,
    }),
    db.helpArticle.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" }, take: 6, include: articleInclude,
    }),
    db.helpFaq.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 6,
      include: { category: { select: { slug: true, title: true } } },
    }),
    db.helpArticleViewDaily.groupBy({
      by: ["articleId"], where: { day: { gte: since } }, _sum: { views: true },
      orderBy: { _sum: { views: "desc" } }, take: 6,
    }),
  ]);
  const countBy = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  // "Popular" = recorded aggregate views (30d), never invented; curated
  // featured articles are labelled as featured, a separate list.
  const popularIds = viewRows.filter((v) => (v._sum.views ?? 0) > 0).map((v) => v.articleId);
  const popularRows = popularIds.length
    ? await db.helpArticle.findMany({
        where: { id: { in: popularIds }, status: "PUBLISHED" }, include: articleInclude,
      })
    : [];
  const viewsBy = new Map(viewRows.map((v) => [v.articleId, v._sum.views ?? 0]));
  res.json({
    item: {
      categories: categories.map((c) => ({
        id: c.id, slug: c.slug, title: c.title, description: c.description,
        icon: c.icon, articleCount: countBy.get(c.id) ?? 0,
      })),
      featured: featured.map((a) => publicArticleDto(a as ArticleRow)),
      popular: popularRows
        .sort((x, y) => (viewsBy.get(y.id) ?? 0) - (viewsBy.get(x.id) ?? 0))
        .map((a) => ({ ...publicArticleDto(a as ArticleRow), views30d: viewsBy.get(a.id) ?? 0 })),
      popularBasis: "Recorded aggregate article views, last 30 days (approximate; no per-user tracking).",
      recent: recent.map((a) => publicArticleDto(a as ArticleRow)),
      faqs: faqs.map(faqDto),
      gettingStarted: featured
        .filter((a) => a.category.slug === "getting-started")
        .map((a) => publicArticleDto(a as ArticleRow)),
    },
  });
}));

function faqDto(f: {
  id: string; slug: string; question: string; answer: string; sortOrder: number;
  category: { slug: string; title: string } | null;
  relatedArticle?: { slug: string; title: string } | null;
}) {
  return {
    id: f.id, slug: f.slug, question: f.question, answer: f.answer,
    category: f.category, sortOrder: f.sortOrder,
    relatedArticle: f.relatedArticle ?? null,
  };
}
const faqInclude = {
  category: { select: { slug: true, title: true } },
  relatedArticle: { select: { slug: true, title: true } },
} as const;

router.get("/api/v1/help/categories", optionalAuth, asyncHandler(async (req, res) => {
  publicCache(res, req);
  const [categories, counts] = await Promise.all([
    db.helpCategory.findMany({ where: { status: "active" }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    db.helpArticle.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED" }, _count: { _all: true } }),
  ]);
  const countBy = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  res.json({
    items: categories.map((c) => ({
      id: c.id, slug: c.slug, title: c.title, description: c.description, icon: c.icon,
      parentId: c.parentId, sortOrder: c.sortOrder, articleCount: countBy.get(c.id) ?? 0,
    })),
  });
}));

router.get("/api/v1/help/categories/:slug", optionalAuth, asyncHandler(async (req, res) => {
  publicCache(res, req);
  const category = await db.helpCategory.findUnique({ where: { slug: String(req.params.slug) } });
  if (!category || category.status !== "active")
    throw new NotFoundError("CATEGORY_NOT_FOUND", "Help category not found.");
  const { page, limit, skip } = pageParams(req.query as Record<string, unknown>);
  const where = { categoryId: category.id, status: "PUBLISHED" };
  const [total, articles, children] = await Promise.all([
    db.helpArticle.count({ where }),
    db.helpArticle.findMany({
      where, orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { publishedAt: "desc" }],
      skip, take: limit, include: articleInclude,
    }),
    db.helpCategory.findMany({
      where: { parentId: category.id, status: "active" }, orderBy: { sortOrder: "asc" },
    }),
  ]);
  res.json({
    item: {
      id: category.id, slug: category.slug, title: category.title,
      description: category.description, icon: category.icon,
      children: children.map((c) => ({ id: c.id, slug: c.slug, title: c.title, description: c.description, icon: c.icon })),
    },
    items: articles.map((a) => publicArticleDto(a as ArticleRow)),
    meta: pageMeta(total, page, limit),
  });
}));

router.get("/api/v1/help/articles", optionalAuth, asyncHandler(async (req, res) => {
  publicCache(res, req);
  const q = parse(z.object({
    category: slugSchema.optional(), tag: slugSchema.optional(),
    featured: z.coerce.boolean().optional(),
  }).passthrough(), req.query);
  const { page, limit, skip } = pageParams(req.query as Record<string, unknown>);
  const where: Prisma.HelpArticleWhereInput = {
    status: "PUBLISHED",
    ...(q.category ? { category: { slug: q.category } } : {}),
    ...(q.tag ? { tags: { some: { tag: { slug: q.tag } } } } : {}),
    ...(q.featured !== undefined ? { featured: q.featured } : {}),
  };
  const [total, articles] = await Promise.all([
    db.helpArticle.count({ where }),
    db.helpArticle.findMany({
      where, orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { publishedAt: "desc" }],
      skip, take: limit, include: articleInclude,
    }),
  ]);
  res.json({ items: articles.map((a) => publicArticleDto(a as ArticleRow)), meta: pageMeta(total, page, limit) });
}));

router.get("/api/v1/help/articles/:slug", optionalAuth, asyncHandler(async (req, res) => {
  publicCache(res, req);
  const article = await db.helpArticle.findUnique({
    where: { slug: String(req.params.slug) }, include: articleInclude,
  });
  // Draft/archived articles are indistinguishable from missing ones.
  if (!article || article.status !== "PUBLISHED")
    throw new NotFoundError("ARTICLE_NOT_FOUND", "Help article not found.");
  const [related, feedbackAgg] = await Promise.all([
    db.helpArticleRelation.findMany({
      where: { articleId: article.id }, orderBy: { sortOrder: "asc" }, take: 6,
      include: { related: { include: articleInclude } },
    }),
    db.helpArticleFeedback.groupBy({
      by: ["helpful"], where: { articleId: article.id }, _count: { _all: true },
    }),
  ]);
  // Aggregate-only view counter (UTC day bucket; no user/IP stored).
  const day = new Date(); day.setUTCHours(0, 0, 0, 0);
  await db.helpArticleViewDaily.upsert({
    where: { articleId_day: { articleId: article.id, day } },
    update: { views: { increment: 1 } },
    create: { articleId: article.id, day, views: 1 },
  }).catch(() => {});
  const helpful = feedbackAgg.find((f) => f.helpful)?._count._all ?? 0;
  const notHelpful = feedbackAgg.find((f) => !f.helpful)?._count._all ?? 0;
  res.json({
    item: {
      ...publicArticleDto(article as ArticleRow, true),
      related: related
        .filter((r) => r.related.status === "PUBLISHED")
        .map((r) => publicArticleDto(r.related as ArticleRow)),
      feedback: { helpful, notHelpful },
    },
  });
}));

router.get("/api/v1/help/faqs", optionalAuth, asyncHandler(async (req, res) => {
  publicCache(res, req);
  const q = parse(z.object({ category: slugSchema.optional() }).passthrough(), req.query);
  const faqs = await db.helpFaq.findMany({
    where: {
      status: "PUBLISHED",
      ...(q.category ? { category: { slug: q.category } } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 100, include: faqInclude,
  });
  res.json({ items: faqs.map(faqDto) });
}));

// ---------- Public search (B01 FTS pattern, published only) ----------
router.get("/api/v1/help/search", optionalAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const q = parse(z.object({
    q: z.string().trim().min(1).max(200),
    category: slugSchema.optional(),
    type: z.enum(["article", "faq", "policy"]).optional(),
  }).passthrough(), req.query);
  const { page, limit, skip } = pageParams(req.query as Record<string, unknown>, 50);
  const term = q.q.toLowerCase();
  const like = `%${term}%`;
  const branches: Prisma.Sql[] = [];
  if (!q.type || q.type === "article") {
    branches.push(Prisma.sql`
      SELECT 'article'::text AS type, a."id", a."slug", a."title",
        left(a."summary", 220) AS snippet, c."title" AS category,
        (CASE WHEN lower(a."title") = ${term} THEN 100
              WHEN lower(a."title") LIKE ${`${term}%`} THEN 80
              WHEN lower(a."title") LIKE ${like} THEN 60 ELSE 0 END
         + ts_rank(a."searchVector", websearch_to_tsquery('english', ${term})) * 40
         + similarity(a."title", ${term}) * 5)::float AS score,
        a."updatedAt" AS "updatedAt"
      FROM "HelpArticle" a JOIN "HelpCategory" c ON c."id" = a."categoryId"
      WHERE a."status" = 'PUBLISHED'
        ${q.category ? Prisma.sql`AND c."slug" = ${q.category}` : Prisma.empty}
        AND (a."searchVector" @@ websearch_to_tsquery('english', ${term})
             OR lower(a."title") LIKE ${like} OR similarity(a."title", ${term}) > 0.3)`);
  }
  if (!q.type || q.type === "faq") {
    branches.push(Prisma.sql`
      SELECT 'faq'::text AS type, f."id", f."slug", f."question" AS title,
        left(f."answer", 220) AS snippet, coalesce(c."title", 'FAQ') AS category,
        (CASE WHEN lower(f."question") LIKE ${like} THEN 60 ELSE 0 END
         + ts_rank(f."searchVector", websearch_to_tsquery('english', ${term})) * 40)::float AS score,
        f."updatedAt" AS "updatedAt"
      FROM "HelpFaq" f LEFT JOIN "HelpCategory" c ON c."id" = f."categoryId"
      WHERE f."status" = 'PUBLISHED'
        ${q.category ? Prisma.sql`AND c."slug" = ${q.category}` : Prisma.empty}
        AND (f."searchVector" @@ websearch_to_tsquery('english', ${term})
             OR lower(f."question") LIKE ${like})`);
  }
  if ((!q.type || q.type === "policy") && !q.category) {
    branches.push(Prisma.sql`
      SELECT 'policy'::text AS type, p."id", p."slug", v."title",
        left(v."summary", 220) AS snippet, 'Policies'::text AS category,
        (CASE WHEN lower(v."title") LIKE ${like} THEN 60 ELSE 0 END
         + ts_rank(v."searchVector", websearch_to_tsquery('english', ${term})) * 40)::float AS score,
        v."updatedAt" AS "updatedAt"
      FROM "PolicyDocument" p JOIN "PolicyVersion" v ON v."policyId" = p."id"
      WHERE p."status" = 'PUBLISHED' AND v."status" = 'PUBLISHED'
        AND coalesce(v."effectiveAt", v."publishedAt") <= now()
        AND v."versionNumber" = (
          SELECT max(v2."versionNumber") FROM "PolicyVersion" v2
          WHERE v2."policyId" = p."id" AND v2."status" = 'PUBLISHED'
            AND coalesce(v2."effectiveAt", v2."publishedAt") <= now())
        AND (v."searchVector" @@ websearch_to_tsquery('english', ${term})
             OR lower(v."title") LIKE ${like})`);
  }
  const union = Prisma.join(branches, " UNION ALL ");
  const rows = await db.$queryRaw<Array<{
    type: string; id: string; slug: string; title: string; snippet: string;
    category: string; score: number; updatedAt: Date;
  }>>(Prisma.sql`SELECT * FROM (${union}) hits ORDER BY score DESC, "updatedAt" DESC LIMIT ${limit + 1} OFFSET ${skip}`);
  const pageRows = rows.slice(0, limit);
  let suggestions: unknown[] = [];
  if (pageRows.length === 0 && page === 1) {
    const featured = await db.helpArticle.findMany({
      where: { status: "PUBLISHED", featured: true },
      orderBy: { sortOrder: "asc" }, take: 5, include: articleInclude,
    });
    suggestions = featured.map((a) => ({
      type: "article", slug: a.slug, title: a.title, category: a.category.title,
      basis: "curated featured article",
    }));
  }
  res.json({
    items: pageRows.map((r) => ({ ...r, updatedAt: iso(r.updatedAt) })),
    meta: { page, limit, hasMore: rows.length > limit },
    suggestions,
  });
}));

// ---------- Article feedback (user or guest client token) ----------
router.post("/api/v1/help/articles/:slug/feedback", optionalAuth, feedbackRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    helpful: z.boolean(),
    comment: safeText(2000).default(""),
    guestKey: z.string().min(16).max(128).optional(),
  }).strict(), req.body);
  const article = await db.helpArticle.findUnique({
    where: { slug: String(req.params.slug) }, select: { id: true, status: true, publishedVersion: true },
  });
  if (!article || article.status !== "PUBLISHED")
    throw new NotFoundError("ARTICLE_NOT_FOUND", "Help article not found.");
  const userId = req.user?.id ?? null;
  if (!userId && !body.guestKey)
    throw new ValidationError("GUEST_KEY_REQUIRED", "Guests must send a random guestKey so feedback can be deduplicated without fingerprinting.");
  const guestKeyHash = userId ? null : createHash("sha256").update(body.guestKey!).digest("hex");
  const existing = await db.helpArticleFeedback.findFirst({
    where: userId ? { articleId: article.id, userId } : { articleId: article.id, guestKeyHash },
  });
  const row = existing
    ? await db.helpArticleFeedback.update({
        where: { id: existing.id },
        data: { helpful: body.helpful, comment: body.comment, versionNumber: article.publishedVersion },
      })
    : await db.helpArticleFeedback.create({
        data: {
          articleId: article.id, versionNumber: article.publishedVersion,
          userId, guestKeyHash, helpful: body.helpful, comment: body.comment,
        },
      });
  res.status(existing ? 200 : 201).json({
    item: { helpful: row.helpful, updated: Boolean(existing) },
    message: "Thanks — feedback is aggregated; individual responses are never shown publicly.",
  });
}));

// ---------- Admin: categories ----------
const categoryBody = z.object({
  title: safeText(160).min(2),
  slug: slugSchema.optional(),
  description: safeText(1000).default(""),
  icon: z.string().max(40).regex(/^[a-z0-9-]+$/).default("book"),
  parentId: z.string().max(128).nullable().default(null),
  sortOrder: z.number().int().min(0).max(10000).default(0),
}).strict();

async function assertNoCategoryCycle(categoryId: string, parentId: string | null) {
  let cursor = parentId;
  const seen = new Set<string>();
  while (cursor) {
    if (cursor === categoryId) throw new ValidationError("CATEGORY_CYCLE", "A category cannot be its own ancestor.");
    if (seen.has(cursor)) break;
    seen.add(cursor);
    const parent = await db.helpCategory.findUnique({ where: { id: cursor }, select: { parentId: true } });
    if (!parent) throw new NotFoundError("CATEGORY_NOT_FOUND", "Parent category not found.");
    cursor = parent.parentId;
  }
}

router.get(`${A}/help/categories`, ...guard("admin.help.read"), asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    db.helpCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
    db.helpArticle.groupBy({ by: ["categoryId"], _count: { _all: true } }),
  ]);
  const countBy = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  res.json({ items: categories.map((c) => ({ ...c, createdAt: iso(c.createdAt), updatedAt: iso(c.updatedAt), articleCount: countBy.get(c.id) ?? 0 })) });
}));

router.post(`${A}/help/categories`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(categoryBody, req.body);
  if (body.parentId) await assertNoCategoryCycle("__new__", body.parentId);
  try {
    const created = await db.$transaction(async (tx) => {
      const row = await tx.helpCategory.create({
        data: { ...body, slug: body.slug ?? slugifyTitle(body.title), createdById: actor.userId },
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.help.category.created", targetType: "help_category", targetId: row.id,
        after: { slug: row.slug, title: row.title }, requestId: req.requestId, ip: req.ip,
      });
      return row;
    });
    res.status(201).json({ item: created });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("SLUG_TAKEN", "That category slug is already in use.");
    throw err;
  }
}));

router.patch(`${A}/help/categories/:id`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(categoryBody.partial().extend({
    status: z.enum(["active", "archived"]).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  }).strict(), req.body);
  const existing = await db.helpCategory.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("CATEGORY_NOT_FOUND", "Help category not found.");
  if (body.expectedVersion && body.expectedVersion !== existing.version)
    throw new ConflictError("VERSION_CONFLICT", "Category changed since you loaded it; reload and retry.");
  if (body.parentId !== undefined) await assertNoCategoryCycle(existing.id, body.parentId);
  const { expectedVersion: _e, ...data } = body;
  try {
    const updated = await db.$transaction(async (tx) => {
      const row = await tx.helpCategory.update({
        where: { id: existing.id }, data: { ...data, version: { increment: 1 } },
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.help.category.updated", targetType: "help_category", targetId: row.id,
        before: { slug: existing.slug, status: existing.status },
        after: { slug: row.slug, status: row.status }, requestId: req.requestId, ip: req.ip,
      });
      return row;
    });
    res.json({ item: updated });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("SLUG_TAKEN", "That category slug is already in use.");
    throw err;
  }
}));

router.delete(`${A}/help/categories/:id`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const existing = await db.helpCategory.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("CATEGORY_NOT_FOUND", "Help category not found.");
  const [articles, children, faqs] = await Promise.all([
    db.helpArticle.count({ where: { categoryId: existing.id } }),
    db.helpCategory.count({ where: { parentId: existing.id } }),
    db.helpFaq.count({ where: { categoryId: existing.id } }),
  ]);
  if (articles + children + faqs > 0)
    throw new ConflictError("CATEGORY_NOT_EMPTY", "Category has articles, subcategories or FAQs — archive it or move content first. Nothing was orphaned.");
  await db.$transaction(async (tx) => {
    await tx.helpCategory.delete({ where: { id: existing.id } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.category.deleted", targetType: "help_category", targetId: existing.id,
      before: { slug: existing.slug }, requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ ok: true });
}));

// ---------- Admin: articles + versions ----------
const articleDraftBody = z.object({
  title: safeText(300).min(3),
  summary: safeText(1000).default(""),
  body: blocksSchema.default([]),
  categoryId: z.string().max(128),
  tagSlugs: z.array(slugSchema).max(20).default([]),
  changeSummary: safeText(1000).default(""),
}).strict();

router.get(`${A}/help/articles`, ...guard("admin.help.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
    categoryId: z.string().max(128).optional(),
  }).passthrough(), req.query);
  const { page, limit, skip } = pageParams(req.query as Record<string, unknown>);
  const where: Prisma.HelpArticleWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.categoryId ? { categoryId: q.categoryId } : {}),
  };
  const [total, articles] = await Promise.all([
    db.helpArticle.count({ where }),
    db.helpArticle.findMany({
      where, orderBy: { updatedAt: "desc" }, skip, take: limit,
      include: { ...articleInclude, versions: { where: { status: "DRAFT" }, select: { id: true, versionNumber: true, updatedAt: true } } },
    }),
  ]);
  res.json({
    items: articles.map((a) => ({
      ...adminArticleDto(a as ArticleRow), hasDraft: a.versions.length > 0,
      draftVersionNumber: a.versions[0]?.versionNumber ?? null,
    })),
    meta: pageMeta(total, page, limit),
  });
}));

router.post(`${A}/help/articles`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(articleDraftBody.extend({ slug: slugSchema.optional() }).strict(), req.body);
  const category = await db.helpCategory.findUnique({ where: { id: body.categoryId } });
  if (!category) throw new NotFoundError("CATEGORY_NOT_FOUND", "Help category not found.");
  const bodyText = blocksToText(body.body);
  try {
    const created = await db.$transaction(async (tx) => {
      const article = await tx.helpArticle.create({
        data: {
          slug: body.slug ?? slugifyTitle(body.title), categoryId: body.categoryId,
          title: body.title, summary: body.summary, body: body.body as Prisma.InputJsonValue,
          bodyText, authorId: actor.userId, readingMinutes: readingMinutes(bodyText),
        },
        include: articleInclude,
      });
      await tx.helpArticleVersion.create({
        data: {
          articleId: article.id, versionNumber: 1, status: "DRAFT",
          title: body.title, summary: body.summary, body: body.body as Prisma.InputJsonValue,
          bodyText, categoryId: body.categoryId, tagSlugs: body.tagSlugs,
          changeSummary: body.changeSummary || "Initial draft",
          baseVersionNumber: 0, authorId: actor.userId,
        },
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.help.article.created", targetType: "help_article", targetId: article.id,
        after: { slug: article.slug, status: "DRAFT" }, requestId: req.requestId, ip: req.ip,
      });
      return article;
    });
    res.status(201).json({ item: adminArticleDto(created as ArticleRow) });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("SLUG_TAKEN", "That article slug is already in use.");
    throw err;
  }
}));

async function adminArticle(id: string) {
  const article = await db.helpArticle.findUnique({
    where: { id },
    include: {
      ...articleInclude,
      versions: {
        orderBy: { versionNumber: "desc" },
        include: { author: { select: { name: true } }, publishedBy: { select: { name: true } } },
      },
    },
  });
  if (!article) throw new NotFoundError("ARTICLE_NOT_FOUND", "Help article not found.");
  return article;
}

router.get(`${A}/help/articles/:id`, ...guard("admin.help.read"), asyncHandler(async (req, res) => {
  const article = await adminArticle(String(req.params.id));
  res.json({
    item: {
      ...adminArticleDto(article as ArticleRow),
      versions: article.versions.map((v) => versionDto(v)),
      draft: article.versions.find((v) => v.status === "DRAFT")
        ? versionDto(article.versions.find((v) => v.status === "DRAFT")!, true) : null,
    },
  });
}));

/** Save draft (creates the single DRAFT version if absent). Published snapshot untouched. */
router.put(`${A}/help/articles/:id/draft`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(articleDraftBody.extend({
    expectedBaseVersion: z.number().int().min(0).optional(),
  }).strict(), req.body);
  const article = await adminArticle(String(req.params.id));
  if (article.status === "ARCHIVED")
    throw new ConflictError("ARTICLE_ARCHIVED", "Restore the article before editing its draft.");
  const category = await db.helpCategory.findUnique({ where: { id: body.categoryId } });
  if (!category) throw new NotFoundError("CATEGORY_NOT_FOUND", "Help category not found.");
  if (body.expectedBaseVersion !== undefined && body.expectedBaseVersion !== article.publishedVersion)
    throw new ConflictError("VERSION_CONFLICT", "The published version changed since you started editing; reload the draft.");
  const bodyText = blocksToText(body.body);
  const draft = article.versions.find((v) => v.status === "DRAFT");
  const saved = await db.$transaction(async (tx) => {
    const row = draft
      ? await tx.helpArticleVersion.update({
          where: { id: draft.id },
          data: {
            title: body.title, summary: body.summary, body: body.body as Prisma.InputJsonValue,
            bodyText, categoryId: body.categoryId, tagSlugs: body.tagSlugs,
            changeSummary: body.changeSummary, authorId: actor.userId,
          },
        })
      : await tx.helpArticleVersion.create({
          data: {
            articleId: article.id,
            versionNumber: (article.versions[0]?.versionNumber ?? 0) + 1,
            status: "DRAFT", title: body.title, summary: body.summary,
            body: body.body as Prisma.InputJsonValue, bodyText,
            categoryId: body.categoryId, tagSlugs: body.tagSlugs,
            changeSummary: body.changeSummary,
            baseVersionNumber: article.publishedVersion, authorId: actor.userId,
          },
        });
    // Never-published articles mirror the draft so admin lists stay truthful;
    // public reads still exclude them by status.
    if (article.publishedVersion === 0) {
      await tx.helpArticle.update({
        where: { id: article.id },
        data: { title: body.title, summary: body.summary, categoryId: body.categoryId, version: { increment: 1 } },
      });
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.draft_saved", targetType: "help_article", targetId: article.id,
      after: { draftVersion: row.versionNumber }, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: versionDto(saved, true) });
}));

router.post(`${A}/help/articles/:id/publish`, ...guard("admin.help.publish"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    featured: z.boolean().optional(), sortOrder: z.number().int().min(0).max(10000).optional(),
  }).strict(), req.body ?? {});
  const article = await adminArticle(String(req.params.id));
  const draft = article.versions.find((v) => v.status === "DRAFT");
  if (!draft) throw new ConflictError("NO_DRAFT", "There is no draft version to publish.");
  if (draft.baseVersionNumber !== article.publishedVersion)
    throw new ConflictError("VERSION_CONFLICT", "Draft is based on an older published version; rebase by saving a fresh draft.");
  const categoryId = draft.categoryId ?? article.categoryId;
  const category = await db.helpCategory.findUnique({ where: { id: categoryId } });
  if (!category || category.status !== "active")
    throw new ValidationError("CATEGORY_ARCHIVED", "Publish into an active category.");
  const tagSlugs = Array.isArray(draft.tagSlugs) ? (draft.tagSlugs as string[]) : [];
  const published = await db.$transaction(async (tx) => {
    await tx.helpArticleVersion.updateMany({
      where: { articleId: article.id, status: "PUBLISHED" }, data: { status: "SUPERSEDED" },
    });
    const version = await tx.helpArticleVersion.update({
      where: { id: draft.id },
      data: { status: "PUBLISHED", publishedById: actor.userId, publishedAt: new Date() },
    });
    const tags = [];
    for (const slug of tagSlugs) {
      tags.push(await tx.helpTag.upsert({
        where: { slug }, update: {},
        create: { slug, name: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) },
      }));
    }
    await tx.helpArticleTag.deleteMany({ where: { articleId: article.id } });
    if (tags.length) await tx.helpArticleTag.createMany({
      data: tags.map((t) => ({ articleId: article.id, tagId: t.id })), skipDuplicates: true,
    });
    const row = await tx.helpArticle.update({
      where: { id: article.id },
      data: {
        status: "PUBLISHED", title: draft.title, summary: draft.summary,
        body: draft.body as Prisma.InputJsonValue, bodyText: draft.bodyText,
        searchText: `${category.title} ${category.slug} ${article.slug} ${tags.map((t) => `${t.name} ${t.slug}`).join(" ")}`,
        categoryId, publishedVersion: draft.versionNumber, publishedAt: new Date(),
        archivedAt: null, readingMinutes: readingMinutes(draft.bodyText),
        ...(body.featured !== undefined ? { featured: body.featured } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
        version: { increment: 1 },
      },
      include: articleInclude,
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.published", targetType: "help_article", targetId: article.id,
      after: { slug: article.slug, version: version.versionNumber },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: adminArticleDto(published as ArticleRow) });
}));

router.post(`${A}/help/articles/:id/archive`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const article = await adminArticle(String(req.params.id));
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.helpArticle.update({
      where: { id: article.id },
      data: { status: "ARCHIVED", archivedAt: new Date(), version: { increment: 1 } },
      include: articleInclude,
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.archived", targetType: "help_article", targetId: article.id,
      before: { status: article.status }, after: { status: "ARCHIVED" },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: adminArticleDto(updated as ArticleRow) });
}));

router.post(`${A}/help/articles/:id/restore`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const article = await adminArticle(String(req.params.id));
  if (article.status !== "ARCHIVED")
    throw new ConflictError("NOT_ARCHIVED", "Only archived articles can be restored.");
  const target = article.publishedVersion > 0 ? "PUBLISHED" : "DRAFT";
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.helpArticle.update({
      where: { id: article.id },
      data: { status: target, archivedAt: null, version: { increment: 1 } },
      include: articleInclude,
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.restored", targetType: "help_article", targetId: article.id,
      after: { status: target }, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: adminArticleDto(updated as ArticleRow) });
}));

router.delete(`${A}/help/articles/:id`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const article = await adminArticle(String(req.params.id));
  if (article.publishedVersion > 0)
    throw new ConflictError("ARTICLE_PUBLISHED", "Published articles are archived, never deleted (history and links must survive).");
  await db.$transaction(async (tx) => {
    await tx.helpArticle.delete({ where: { id: article.id } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.deleted", targetType: "help_article", targetId: article.id,
      before: { slug: article.slug, status: article.status }, requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ ok: true });
}));

router.get(`${A}/help/articles/:id/versions`, ...guard("admin.help.read"), asyncHandler(async (req, res) => {
  const article = await adminArticle(String(req.params.id));
  res.json({ items: article.versions.map((v) => versionDto(v)) });
}));

router.get(`${A}/help/articles/:id/versions/:versionNumber`, ...guard("admin.help.read"), asyncHandler(async (req, res) => {
  const article = await adminArticle(String(req.params.id));
  const version = article.versions.find((v) => v.versionNumber === Number(req.params.versionNumber));
  if (!version) throw new NotFoundError("VERSION_NOT_FOUND", "Article version not found.");
  res.json({ item: versionDto(version, true) });
}));

router.get(`${A}/help/articles/:id/compare`, ...guard("admin.help.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({
    from: z.coerce.number().int().min(1), to: z.coerce.number().int().min(1),
  }).passthrough(), req.query);
  const article = await adminArticle(String(req.params.id));
  const from = article.versions.find((v) => v.versionNumber === q.from);
  const to = article.versions.find((v) => v.versionNumber === q.to);
  if (!from || !to) throw new NotFoundError("VERSION_NOT_FOUND", "Article version not found.");
  res.json({
    item: {
      from: versionDto(from), to: versionDto(to),
      titleChanged: from.title !== to.title, summaryChanged: from.summary !== to.summary,
      blocks: compareBlocks(from.body, to.body),
    },
  });
}));

/** Restore = copy a historical version into a NEW draft; history is never rewritten. */
router.post(`${A}/help/articles/:id/versions/:versionNumber/restore`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const article = await adminArticle(String(req.params.id));
  const source = article.versions.find((v) => v.versionNumber === Number(req.params.versionNumber));
  if (!source) throw new NotFoundError("VERSION_NOT_FOUND", "Article version not found.");
  if (article.versions.some((v) => v.status === "DRAFT"))
    throw new ConflictError("DRAFT_EXISTS", "A draft already exists; publish or discard it before restoring.");
  const draft = await db.$transaction(async (tx) => {
    const row = await tx.helpArticleVersion.create({
      data: {
        articleId: article.id,
        versionNumber: (article.versions[0]?.versionNumber ?? 0) + 1,
        status: "DRAFT", title: source.title, summary: source.summary,
        body: source.body as Prisma.InputJsonValue, bodyText: source.bodyText,
        categoryId: source.categoryId ?? article.categoryId, tagSlugs: source.tagSlugs as Prisma.InputJsonValue,
        changeSummary: `Restored from version ${source.versionNumber}`,
        baseVersionNumber: article.publishedVersion, authorId: actor.userId,
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.version_restored", targetType: "help_article", targetId: article.id,
      after: { fromVersion: source.versionNumber, draftVersion: row.versionNumber },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.status(201).json({ item: versionDto(draft, true) });
}));

router.delete(`${A}/help/articles/:id/draft`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const article = await adminArticle(String(req.params.id));
  const draft = article.versions.find((v) => v.status === "DRAFT");
  if (!draft) throw new NotFoundError("DRAFT_NOT_FOUND", "No draft version exists.");
  await db.$transaction(async (tx) => {
    await tx.helpArticleVersion.delete({ where: { id: draft.id } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.draft_discarded", targetType: "help_article", targetId: article.id,
      before: { draftVersion: draft.versionNumber }, requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ ok: true });
}));

router.put(`${A}/help/articles/:id/related`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    relatedIds: z.array(z.string().max(128)).max(12),
  }).strict(), req.body);
  const article = await adminArticle(String(req.params.id));
  const ids = [...new Set(body.relatedIds)].filter((id) => id !== article.id);
  const found = await db.helpArticle.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new NotFoundError("ARTICLE_NOT_FOUND", "A related article was not found.");
  await db.$transaction(async (tx) => {
    await tx.helpArticleRelation.deleteMany({ where: { articleId: article.id } });
    if (ids.length) await tx.helpArticleRelation.createMany({
      data: ids.map((relatedId, i) => ({ articleId: article.id, relatedId, sortOrder: i })),
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.article.related_updated", targetType: "help_article", targetId: article.id,
      after: { related: ids.length }, requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ ok: true, related: ids.length });
}));

// ---------- Admin: FAQ + feedback ----------
const faqBody = z.object({
  question: safeText(500).min(5),
  answer: safeText(5000).min(5),
  slug: slugSchema.optional(),
  categoryId: z.string().max(128).nullable().default(null),
  relatedArticleId: z.string().max(128).nullable().default(null),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
}).strict();

router.get(`${A}/help/faqs`, ...guard("admin.help.read"), asyncHandler(async (_req, res) => {
  const faqs = await db.helpFaq.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 200, include: faqInclude,
  });
  res.json({ items: faqs.map((f) => ({ ...faqDto(f), status: f.status, categoryId: f.categoryId, relatedArticleId: f.relatedArticleId, rowVersion: f.version })) });
}));

router.post(`${A}/help/faqs`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(faqBody, req.body);
  try {
    const created = await db.$transaction(async (tx) => {
      const row = await tx.helpFaq.create({
        data: { ...body, slug: body.slug ?? slugifyTitle(body.question) }, include: faqInclude,
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.help.faq.created", targetType: "help_faq", targetId: row.id,
        after: { slug: row.slug, status: row.status }, requestId: req.requestId, ip: req.ip,
      });
      return row;
    });
    res.status(201).json({ item: { ...faqDto(created), status: created.status } });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("SLUG_TAKEN", "That FAQ slug is already in use.");
    throw err;
  }
}));

router.patch(`${A}/help/faqs/:id`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(faqBody.partial().strict(), req.body);
  const existing = await db.helpFaq.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("FAQ_NOT_FOUND", "FAQ not found.");
  try {
    const updated = await db.$transaction(async (tx) => {
      const row = await tx.helpFaq.update({
        where: { id: existing.id }, data: { ...body, version: { increment: 1 } }, include: faqInclude,
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.help.faq.updated", targetType: "help_faq", targetId: row.id,
        before: { status: existing.status }, after: { status: row.status },
        requestId: req.requestId, ip: req.ip,
      });
      return row;
    });
    res.json({ item: { ...faqDto(updated), status: updated.status } });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("SLUG_TAKEN", "That FAQ slug is already in use.");
    throw err;
  }
}));

router.delete(`${A}/help/faqs/:id`, ...guard("admin.help.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const existing = await db.helpFaq.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) throw new NotFoundError("FAQ_NOT_FOUND", "FAQ not found.");
  await db.$transaction(async (tx) => {
    await tx.helpFaq.delete({ where: { id: existing.id } });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.help.faq.deleted", targetType: "help_faq", targetId: existing.id,
      before: { slug: existing.slug }, requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ ok: true });
}));

router.get(`${A}/help/feedback`, ...guard("admin.help.read"), asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query as Record<string, unknown>);
  const [total, rows, agg] = await Promise.all([
    db.helpArticleFeedback.count(),
    db.helpArticleFeedback.findMany({
      orderBy: { createdAt: "desc" }, skip, take: limit,
      include: { article: { select: { slug: true, title: true } } },
    }),
    db.helpArticleFeedback.groupBy({ by: ["helpful"], _count: { _all: true } }),
  ]);
  res.json({
    // Comments are visible to authorized staff only; identity is not exposed.
    items: rows.map((r) => ({
      id: r.id, article: r.article, versionNumber: r.versionNumber,
      helpful: r.helpful, comment: r.comment, source: r.userId ? "signed-in" : "guest",
      createdAt: iso(r.createdAt),
    })),
    summary: {
      helpful: agg.find((a) => a.helpful)?._count._all ?? 0,
      notHelpful: agg.find((a) => !a.helpful)?._count._all ?? 0,
    },
    meta: pageMeta(total, page, limit),
  });
}));

// ---------- Admin: analytics (actuals only, definitions in docs) ----------
router.get(`${A}/help/analytics`, ...guard("admin.help.analytics"), asyncHandler(async (req, res) => {
  const q = parse(z.object({ days: z.coerce.number().int().min(1).max(365).default(30) }).passthrough(), req.query);
  const since = new Date(Date.now() - q.days * 24 * 3600_000);
  const [
    ticketsByStatus, ticketsByCategory, ticketsCreated, resolved,
    firstResponse, resolution, satisfaction, articlesByStatus,
    feedbackAgg, views, acceptances, searchesNote,
  ] = await Promise.all([
    db.supportTicket.groupBy({ by: ["status"], _count: { _all: true } }),
    db.supportTicket.groupBy({
      by: ["category"], where: { createdAt: { gte: since } }, _count: { _all: true },
    }),
    db.supportTicket.count({ where: { createdAt: { gte: since } } }),
    db.supportTicket.count({ where: { resolvedAt: { gte: since } } }),
    db.$queryRaw<Array<{ avg_seconds: number | null; n: bigint }>>`
      SELECT avg(extract(epoch from ("firstResponseAt" - "createdAt")))::float AS avg_seconds,
             count(*)::bigint AS n
      FROM "SupportTicket"
      WHERE "firstResponseAt" IS NOT NULL AND "createdAt" >= ${since}`,
    db.$queryRaw<Array<{ avg_seconds: number | null; n: bigint }>>`
      SELECT avg(extract(epoch from ("resolvedAt" - "createdAt")))::float AS avg_seconds,
             count(*)::bigint AS n
      FROM "SupportTicket"
      WHERE "resolvedAt" IS NOT NULL AND "resolvedAt" >= ${since}`,
    db.supportTicketSatisfaction.aggregate({
      where: { createdAt: { gte: since } }, _avg: { rating: true }, _count: { _all: true },
    }),
    db.helpArticle.groupBy({ by: ["status"], _count: { _all: true } }),
    db.helpArticleFeedback.groupBy({
      by: ["helpful"], where: { createdAt: { gte: since } }, _count: { _all: true },
    }),
    db.helpArticleViewDaily.aggregate({
      where: { day: { gte: since } }, _sum: { views: true },
    }),
    db.policyAcceptance.count({ where: { acceptedAt: { gte: since } } }),
    Promise.resolve("Help search volume is not tracked per query (privacy); no search analytics are fabricated."),
  ]);
  res.json({
    item: {
      windowDays: q.days, since: since.toISOString(),
      definitions: "Observed actuals only. No SLA target is configured, so no SLA attainment is reported. First response = first agent reply (internal notes excluded). Resolution = created→resolved. Views are aggregate-only.",
      tickets: {
        created: ticketsCreated, resolved,
        byStatus: Object.fromEntries(ticketsByStatus.map((t) => [t.status, t._count._all])),
        byCategory: Object.fromEntries(ticketsByCategory.map((t) => [t.category, t._count._all])),
        firstResponseAvgSeconds: firstResponse[0]?.avg_seconds ?? null,
        firstResponseSample: Number(firstResponse[0]?.n ?? 0),
        resolutionAvgSeconds: resolution[0]?.avg_seconds ?? null,
        resolutionSample: Number(resolution[0]?.n ?? 0),
        satisfactionAvg: satisfaction._avg.rating, satisfactionCount: satisfaction._count._all,
      },
      help: {
        articlesByStatus: Object.fromEntries(articlesByStatus.map((a) => [a.status, a._count._all])),
        feedbackHelpful: feedbackAgg.find((f) => f.helpful)?._count._all ?? 0,
        feedbackNotHelpful: feedbackAgg.find((f) => !f.helpful)?._count._all ?? 0,
        views: views._sum.views ?? 0,
        searchNote: searchesNote,
      },
      policies: { acceptances: acceptances },
    },
  });
}));
