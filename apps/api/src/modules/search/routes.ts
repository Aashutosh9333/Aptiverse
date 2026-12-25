import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { searchRateLimit } from "../../middleware/rate-limit.js";
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../../shared/errors.js";
import {
  SEARCH_TYPES,
  normalizeQuery,
  recordSearch,
  search,
  titleSuggestions,
  trendingQueries,
  type SearchType,
} from "./service.js";

// B01 global search API. Public catalogue search works as guest; personal
// filters + notes + history require a session. GET endpoints never record
// history — only an intentional POST /search/history does (submit /
// suggestion click / result click in the UI).

export const router = Router();

const csv = (maxItems: number) =>
  z
    .string()
    .max(200)
    .optional()
    .transform((v) =>
      v
        ? [...new Set(v.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, maxItems)
        : [],
    );

const searchQuerySchema = z.object({
  q: z.string().max(100).optional().default(""),
  type: z.enum(SEARCH_TYPES).optional(),
  types: csv(12),
  level: z.string().max(40).optional(),
  tech: z.string().max(40).optional(),
  source: z.string().max(60).optional(),
  date: z.enum(["week", "month", "year"]).optional(),
  personal: csv(3),
  sort: z.enum(["relevance", "title", "newest"]).optional().default("relevance"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

const DATE_DAYS = { week: 7, month: 30, year: 365 } as const;
const PERSONAL_VALUES = ["saved", "enrolled", "workspace"];

function parse<T>(schema: z.ZodType<T>, data: unknown, code: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(code, "Invalid search parameters.", {
      issues: result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }
  return result.data;
}

router.get(
  "/api/v1/search",
  optionalAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const params = parse(searchQuerySchema, req.query, "INVALID_SEARCH");
    const types = (
      params.type
        ? [params.type]
        : params.types.length
          ? params.types
          : [...SEARCH_TYPES]
    ) as SearchType[];
    for (const t of types) {
      if (!SEARCH_TYPES.includes(t)) {
        throw new ValidationError("INVALID_SEARCH", `Unknown search type: ${t}`);
      }
    }
    const personal = params.personal.filter((p) => PERSONAL_VALUES.includes(p));
    if (personal.length !== params.personal.length) {
      throw new ValidationError("INVALID_SEARCH", "Unknown personal filter.");
    }
    if (personal.length > 0 && !req.user) {
      throw new UnauthorizedError(
        "UNAUTHORIZED",
        "Sign in to use personal search filters.",
      );
    }
    const outcome = await search({
      q: params.q,
      types,
      level: params.level,
      tech: params.tech,
      source: params.source,
      dateDays: params.date ? DATE_DAYS[params.date] : undefined,
      personal,
      sort: params.sort,
      limit: params.limit,
      offset: (params.page - 1) * params.limit,
      userId: req.user?.id ?? null,
    });
    res.json({
      query: params.q,
      results: outcome.results,
      facets: { types: outcome.facets },
      meta: {
        total: outcome.total,
        page: params.page,
        limit: params.limit,
        pageCount: Math.max(1, Math.ceil(outcome.total / params.limit)),
        hasMore: params.page * params.limit < outcome.total,
      },
    });
  }),
);

const limitSchema = (def: number, max: number) =>
  z.object({
    limit: z.coerce.number().int().min(1).max(max).optional().default(def),
  });

router.get(
  "/api/v1/search/suggestions",
  optionalAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const { q, limit } = parse(
      z.object({
        q: z.string().max(100).optional().default(""),
        limit: z.coerce.number().int().min(1).max(20).optional().default(8),
      }),
      req.query,
      "INVALID_SEARCH",
    );
    const normalized = normalizeQuery(q);
    const [titles, history, trending] = await Promise.all([
      normalized ? titleSuggestions(q, limit) : Promise.resolve([]),
      req.user
        ? db.searchHistory.findMany({
            where: {
              userId: req.user.id,
              ...(normalized ? { normalizedQuery: { startsWith: normalized } } : {}),
            },
            orderBy: { lastSearchedAt: "desc" },
            take: limit,
            select: { id: true, query: true, lastSearchedAt: true },
          })
        : Promise.resolve([]),
      trendingQueries(limit),
    ]);
    res.json({
      suggestions: titles,
      history,
      trending: normalized
        ? trending.filter((t) => normalizeQuery(t.query).startsWith(normalized))
        : trending,
    });
  }),
);

router.get(
  "/api/v1/search/trending",
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const { limit } = parse(limitSchema(8, 20), req.query, "INVALID_SEARCH");
    res.json({ items: await trendingQueries(limit) });
  }),
);

router.get(
  "/api/v1/search/categories",
  optionalAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const [techRows, levels, sources, browse] = await Promise.all([
      db.$queryRaw<{ tech: string }[]>`
        SELECT DISTINCT tech FROM (
          SELECT unnest(tags) AS tech FROM "Resource" WHERE status = 'curated'
          UNION ALL
          SELECT unnest(skills) AS tech FROM "ContributionTask" WHERE status = 'available'
          UNION ALL
          SELECT t."name" AS tech FROM "Technology" t
          JOIN "ProjectTechnology" pt ON pt."technologyId" = t."id"
          JOIN "Project" pr ON pr."id" = pt."projectId"
          WHERE pr."status" = 'published' AND pr."visibility" = 'public'
        ) t ORDER BY tech ASC LIMIT 50`,
      db.resource.findMany({
        where: { status: "curated" },
        distinct: ["level"],
        select: { level: true },
        orderBy: { level: "asc" },
      }),
      db.resource.findMany({
        where: { status: "curated" },
        distinct: ["source"],
        select: { source: true },
        orderBy: { source: "asc" },
      }),
      search({
        q: "",
        types: [...SEARCH_TYPES],
        personal: [],
        sort: "newest",
        limit: 1,
        offset: 0,
        userId: req.user?.id ?? null,
      }),
    ]);
    res.json({
      types: SEARCH_TYPES.map((t) => ({ type: t, count: browse.facets[t] })),
      techs: techRows.map((r) => r.tech),
      levels: [
        ...new Set([
          ...levels.map((l) => l.level),
          "Beginner",
          "Intermediate",
          "Advanced",
        ]),
      ],
      sources: ["Aptiverse", ...sources.map((s) => s.source)],
    });
  }),
);

// --- History (private, owner-scoped) ---
router.get(
  "/api/v1/search/history",
  requireAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const { limit } = parse(limitSchema(20, 50), req.query, "INVALID_SEARCH");
    const items = await db.searchHistory.findMany({
      where: { userId: req.user!.id },
      orderBy: { lastSearchedAt: "desc" },
      take: limit,
    });
    res.json({ items });
  }),
);

const historyCreateSchema = z.object({
  query: z.string().trim().min(1).max(100),
  filters: z.record(z.string(), z.unknown()).optional(),
  resultCount: z.number().int().min(0).max(1_000_000).optional(),
});

router.post(
  "/api/v1/search/history",
  requireAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(historyCreateSchema, req.body, "INVALID_SEARCH_HISTORY");
    const item = await recordSearch(
      req.user!.id,
      body.query,
      body.filters as never,
      body.resultCount,
    );
    res.status(201).json({ item });
  }),
);

router.delete(
  "/api/v1/search/history/:id",
  requireAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const deleted = await db.searchHistory.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (deleted.count === 0) {
      throw new NotFoundError(
        "SEARCH_HISTORY_NOT_FOUND",
        "History entry not found.",
      );
    }
    res.status(204).send();
  }),
);

router.delete(
  "/api/v1/search/history",
  requireAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const deleted = await db.searchHistory.deleteMany({
      where: { userId: req.user!.id },
    });
    res.json({ ok: true, deleted: deleted.count });
  }),
);
