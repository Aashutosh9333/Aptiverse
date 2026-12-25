import { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";

// Global search over REAL entities only (B01.03): learning paths, topics
// (lessons), curated resources, available contribution tasks, and the
// signed-in user's own notes. PostgreSQL FTS (weighted generated tsvector
// columns + GIN, websearch_to_tsquery, ts_rank) with pg_trgm title
// similarity as a low-weight typo/prefix signal. All user input reaches SQL
// as bound parameters (Prisma.sql) — never string interpolation.
//
// Future searchable types (projects, jobs, public profiles, …) register by
// adding one branch builder to SEARCHABLE_TYPES below + a type literal; the
// API shape (discriminated `type`) does not change. See
// docs/backend/B01/architecture.md "Registering a future searchable type".

export const SEARCH_TYPES = [
  "learning_path",
  "topic",
  "resource",
  "task",
  "note",
  // B02: published public projects (private personal projects never appear).
  "project",
  // B04: public + published + unrestricted profiles only. Matching runs
  // over the published snapshot text, never draft profile fields.
  "profile",
  // B05: published, unexpired jobs only (paused/closed/expired/private excluded).
  "job",
  // B11: published help articles only (drafts/tickets/notes never appear).
  "help_article",
  // B12: published/archived unrestricted discussions only (drafts,
  // removed, deleted and restricted threads never appear).
  "discussion",
  // B13: published canonical research-paper metadata only. Private
  // notes/annotations/documents/library state never appear.
  "research_paper",
] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

export interface SearchParams {
  q: string;
  types: SearchType[];
  level?: string;
  tech?: string;
  source?: string;
  /** Updated within N days. */
  dateDays?: number;
  personal: string[]; // saved | enrolled | workspace
  sort: "relevance" | "title" | "newest";
  limit: number;
  offset: number;
  userId: string | null;
}

export interface SearchResultRow {
  type: SearchType;
  id: string;
  title: string;
  description: string;
  snippet: string;
  href: string;
  meta: string[];
  tech: string[];
  level: string | null;
  source: string;
  updatedAt: Date;
  score: number;
  saved: boolean;
  enrolled: boolean;
}

export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Queries that must never enter the anonymous trending aggregate. */
export function looksSensitive(normalized: string): boolean {
  return (
    /[^\s@]+@[^\s@]+\.[^\s@]+/.test(normalized) || // email
    /(\+?\d[\s-]?){10,}/.test(normalized) // phone-like digit run
  );
}

const LEVEL_TO_TASK_LEVEL: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

function scoreExpr(tableAlias: string, q: string): Prisma.Sql {
  if (!q) return Prisma.sql`0::float`;
  const like = `%${q}%`;
  const prefix = `${q}%`;
  // Ranking (documented in search-ranking.md):
  // exact title 100 > title prefix 80 > title contains 60 >
  // keyword/tag in B-weight vector (via ts_rank) > description (C weight).
  return Prisma.sql`(
    CASE WHEN lower(${Prisma.raw(tableAlias)}."title") = ${q} THEN 100
         WHEN lower(${Prisma.raw(tableAlias)}."title") LIKE ${prefix} THEN 80
         WHEN lower(${Prisma.raw(tableAlias)}."title") LIKE ${like} THEN 60
         ELSE 0 END
    + ts_rank(${Prisma.raw(tableAlias)}."searchVector",
              websearch_to_tsquery('english', ${q})) * 40
    + similarity(${Prisma.raw(tableAlias)}."title", ${q}) * 5
  )::float`;
}

function matchExpr(tableAlias: string, q: string): Prisma.Sql {
  if (!q) return Prisma.sql`TRUE`;
  const like = `%${q}%`;
  return Prisma.sql`(
    ${Prisma.raw(tableAlias)}."searchVector" @@ websearch_to_tsquery('english', ${q})
    OR lower(${Prisma.raw(tableAlias)}."title") LIKE ${like}
    OR similarity(${Prisma.raw(tableAlias)}."title", ${q}) > 0.3
  )`;
}

interface BranchContext {
  q: string;
  level?: string;
  tech?: string;
  source?: string;
  since: Date | null;
  personal: string[];
  userId: string | null;
}

type BranchBuilder = (ctx: BranchContext) => Prisma.Sql | null;

const dateCond = (alias: string, since: Date | null): Prisma.Sql =>
  since
    ? Prisma.sql`AND ${Prisma.raw(alias)}."updatedAt" >= ${since}`
    : Prisma.empty;

const techTextCond = (alias: string, tech?: string): Prisma.Sql =>
  tech
    ? Prisma.sql`AND lower(${Prisma.raw(alias)}."title") LIKE ${`%${tech.toLowerCase()}%`}`
    : Prisma.empty;

// Each builder returns NULL when the active filters exclude that type
// entirely (e.g. a level filter excludes paths, which have no level).
export const SEARCHABLE_TYPES: Record<SearchType, BranchBuilder> = {
  learning_path: (ctx) => {
    if (ctx.level) return null;
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.includes("saved") || ctx.personal.includes("workspace"))
      return null;
    const enrolledOnly = ctx.personal.includes("enrolled");
    return Prisma.sql`
      SELECT 'learning_path'::text AS type, p."id", p."title",
        p."description", left(p."description", 180) AS snippet,
        ('/learn/' || p."slug") AS href,
        ARRAY['Learning Path', p."status"]::text[] AS meta,
        ARRAY[]::text[] AS tech, NULL::text AS level,
        'Aptiverse'::text AS source, p."updatedAt",
        ${scoreExpr("p", ctx.q)} AS score,
        FALSE AS saved,
        EXISTS (SELECT 1 FROM "Enrollment" e
                WHERE e."pathId" = p."id" AND e."userId" = ${ctx.userId ?? ""}) AS enrolled
      FROM "LearningPath" p
      WHERE p."status" <> 'draft'
        AND ${matchExpr("p", ctx.q)}
        ${dateCond("p", ctx.since)}
        ${techTextCond("p", ctx.tech)}
        ${enrolledOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "Enrollment" e WHERE e."pathId" = p."id" AND e."userId" = ${ctx.userId ?? ""})` : Prisma.empty}`;
  },

  topic: (ctx) => {
    if (ctx.level) return null;
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.includes("saved") || ctx.personal.includes("workspace"))
      return null;
    const enrolledOnly = ctx.personal.includes("enrolled");
    return Prisma.sql`
      SELECT 'topic'::text AS type, t."id", t."title",
        t."module" AS description, t."module" AS snippet,
        ('/learn/' || p."slug" || '/' || t."slug") AS href,
        ARRAY['Lesson', t."module", p."title"]::text[] AS meta,
        ARRAY[]::text[] AS tech, NULL::text AS level,
        'Aptiverse'::text AS source, t."updatedAt",
        ${scoreExpr("t", ctx.q)} AS score,
        FALSE AS saved,
        EXISTS (SELECT 1 FROM "Enrollment" e
                WHERE e."pathId" = p."id" AND e."userId" = ${ctx.userId ?? ""}) AS enrolled
      FROM "Topic" t
      JOIN "LearningPath" p ON p."id" = t."pathId"
      WHERE t."status" = 'live' AND p."status" <> 'draft'
        AND ${matchExpr("t", ctx.q)}
        ${dateCond("t", ctx.since)}
        ${ctx.tech ? Prisma.sql`AND (lower(t."title") LIKE ${`%${ctx.tech.toLowerCase()}%`} OR lower(t."module") LIKE ${`%${ctx.tech.toLowerCase()}%`} OR lower(p."title") LIKE ${`%${ctx.tech.toLowerCase()}%`})` : Prisma.empty}
        ${enrolledOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "Enrollment" e WHERE e."pathId" = p."id" AND e."userId" = ${ctx.userId ?? ""})` : Prisma.empty}`;
  },

  resource: (ctx) => {
    if (ctx.personal.includes("enrolled") || ctx.personal.includes("workspace"))
      return null;
    const savedOnly = ctx.personal.includes("saved");
    return Prisma.sql`
      SELECT 'resource'::text AS type, r."id", r."title",
        r."description", left(r."description", 180) AS snippet,
        '/library'::text AS href,
        ARRAY[r."type", r."source", r."access", r."level"]::text[] AS meta,
        r."tags" AS tech, r."level",
        r."source", r."updatedAt",
        ${scoreExpr("r", ctx.q)} AS score,
        EXISTS (SELECT 1 FROM "SavedResource" s
                WHERE s."resourceId" = r."id" AND s."userId" = ${ctx.userId ?? ""}) AS saved,
        FALSE AS enrolled
      FROM "Resource" r
      WHERE r."status" = 'curated'
        AND ${matchExpr("r", ctx.q)}
        ${dateCond("r", ctx.since)}
        ${ctx.level ? Prisma.sql`AND lower(r."level") LIKE ${`%${ctx.level.toLowerCase()}%`}` : Prisma.empty}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM unnest(r."tags") tag WHERE lower(tag) = ${ctx.tech.toLowerCase()})` : Prisma.empty}
        ${ctx.source ? Prisma.sql`AND (r."source" = ${ctx.source} OR ${ctx.source} = 'External Resources')` : Prisma.empty}
        ${savedOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "SavedResource" s WHERE s."resourceId" = r."id" AND s."userId" = ${ctx.userId ?? ""})` : Prisma.empty}`;
  },

  task: (ctx) => {
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.includes("enrolled") || ctx.personal.includes("workspace"))
      return null;
    const savedOnly = ctx.personal.includes("saved");
    const taskLevel = ctx.level
      ? LEVEL_TO_TASK_LEVEL[ctx.level.toLowerCase()]
      : undefined;
    if (ctx.level && taskLevel === undefined) return null;
    return Prisma.sql`
      SELECT 'task'::text AS type, k."id", k."title",
        k."description", left(k."description", 180) AS snippet,
        ('/tasks/' || lower(k."id")) AS href,
        ARRAY[k."id", 'Level ' || k."level"::text, k."status"]::text[] AS meta,
        k."skills" AS tech,
        (CASE k."level" WHEN 1 THEN 'Beginner' WHEN 2 THEN 'Intermediate' ELSE 'Advanced' END) AS level,
        'Aptiverse'::text AS source, k."updatedAt",
        ${scoreExpr("k", ctx.q)} AS score,
        EXISTS (SELECT 1 FROM "SavedTask" s
                WHERE s."taskId" = k."id" AND s."userId" = ${ctx.userId ?? ""}) AS saved,
        FALSE AS enrolled
      FROM "ContributionTask" k
      WHERE k."status" = 'available'
        AND ${matchExpr("k", ctx.q)}
        ${dateCond("k", ctx.since)}
        ${taskLevel !== undefined ? Prisma.sql`AND k."level" = ${taskLevel}` : Prisma.empty}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM unnest(k."skills") sk WHERE lower(sk) = ${ctx.tech.toLowerCase()})` : Prisma.empty}
        ${savedOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "SavedTask" s WHERE s."taskId" = k."id" AND s."userId" = ${ctx.userId ?? ""})` : Prisma.empty}`;
  },

  project: (ctx) => {
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    const savedOnly = ctx.personal.includes("saved");
    const enrolledOnly =
      ctx.personal.includes("enrolled") || ctx.personal.includes("workspace");
    return Prisma.sql`
      SELECT 'project'::text AS type, pr."id", pr."title",
        pr."summary" AS description, left(pr."summary", 180) AS snippet,
        ('/projects/' || pr."slug") AS href,
        ARRAY['Project', pr."category", pr."mode"]::text[] AS meta,
        COALESCE((SELECT array_agg(t."name" ORDER BY pt."position")
                  FROM "ProjectTechnology" pt
                  JOIN "Technology" t ON t."id" = pt."technologyId"
                  WHERE pt."projectId" = pr."id"), ARRAY[]::text[]) AS tech,
        (CASE pr."level" WHEN 'beginner' THEN 'Beginner'
              WHEN 'intermediate' THEN 'Intermediate' ELSE 'Advanced' END) AS level,
        'Aptiverse'::text AS source, pr."updatedAt",
        ${scoreExpr("pr", ctx.q)} AS score,
        EXISTS (SELECT 1 FROM "SavedProject" s
                WHERE s."projectId" = pr."id" AND s."userId" = ${ctx.userId ?? ""}) AS saved,
        EXISTS (SELECT 1 FROM "ProjectEnrollment" e
                WHERE e."projectId" = pr."id" AND e."userId" = ${ctx.userId ?? ""}) AS enrolled
      FROM "Project" pr
      WHERE pr."status" = 'published' AND pr."visibility" = 'public'
        AND ${matchExpr("pr", ctx.q)}
        ${dateCond("pr", ctx.since)}
        ${ctx.level ? Prisma.sql`AND pr."level" = ${ctx.level.toLowerCase()}` : Prisma.empty}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM "ProjectTechnology" pt JOIN "Technology" t ON t."id" = pt."technologyId" WHERE pt."projectId" = pr."id" AND lower(t."name") = ${ctx.tech.toLowerCase()})` : Prisma.empty}
        ${savedOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "SavedProject" s WHERE s."projectId" = pr."id" AND s."userId" = ${ctx.userId ?? ""})` : Prisma.empty}
        ${enrolledOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "ProjectEnrollment" e WHERE e."projectId" = pr."id" AND e."userId" = ${ctx.userId ?? ""})` : Prisma.empty}`;
  },

  profile: (ctx) => {
    if (ctx.level) return null;
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.length > 0) return null;
    const like = `%${ctx.q}%`;
    const prefix = `${ctx.q}%`;
    const score = ctx.q
      ? Prisma.sql`(
          CASE WHEN lower(pf."publishedDisplayName") = ${ctx.q} THEN 100
               WHEN lower(pf."publishedDisplayName") LIKE ${prefix} THEN 80
               WHEN lower(pf."publishedDisplayName") LIKE ${like} THEN 60
               WHEN lower(up."handle") LIKE ${prefix} THEN 70
               ELSE 0 END
          + ts_rank(pf."searchVector",
                    websearch_to_tsquery('english', ${ctx.q})) * 40
          + similarity(coalesce(pf."publishedDisplayName",''), ${ctx.q}) * 5
        )::float`
      : Prisma.sql`0::float`;
    const match = ctx.q
      ? Prisma.sql`(
          pf."searchVector" @@ websearch_to_tsquery('english', ${ctx.q})
          OR lower(pf."publishedDisplayName") LIKE ${like}
          OR lower(up."handle") LIKE ${like}
          OR similarity(coalesce(pf."publishedDisplayName",''), ${ctx.q}) > 0.3
        )`
      : Prisma.sql`TRUE`;
    return Prisma.sql`
      SELECT 'profile'::text AS type, up."userId" AS id,
        coalesce(pf."publishedDisplayName", up."handle") AS title,
        coalesce(pf."publishedHeadline", '') AS description,
        left(coalesce(pf."publishedHeadline", ''), 180) AS snippet,
        ('/p/' || up."handle") AS href,
        ARRAY['Profile', '@' || up."handle"]::text[] AS meta,
        COALESCE((SELECT array_agg(ps."name" ORDER BY ps."position")
                  FROM "PortfolioSkill" ps
                  WHERE ps."portfolioId" = pf."id"
                    AND ps."visibility" = 'public'), ARRAY[]::text[]) AS tech,
        NULL::text AS level,
        'Aptiverse'::text AS source, pf."updatedAt",
        ${score} AS score,
        FALSE AS saved, FALSE AS enrolled
      FROM "Portfolio" pf
      JOIN "UserProfile" up ON up."userId" = pf."userId"
      JOIN "User" u ON u."id" = pf."userId"
      WHERE pf."status" = 'published' AND pf."visibility" = 'public'
        AND up."visibility" = 'public' AND up."restricted" = FALSE
        AND up."handle" IS NOT NULL AND u."banned" = FALSE
        AND NOT EXISTS (SELECT 1 FROM "PrivacyPreference" pp WHERE pp."userId" = pf."userId" AND pp."searchDiscoverable" = FALSE)
        AND NOT EXISTS (SELECT 1 FROM "AccountLifecycle" al WHERE al."userId" = pf."userId" AND al."state" <> 'active')
        AND ${match}
        ${dateCond("pf", ctx.since)}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM "PortfolioSkill" ps WHERE ps."portfolioId" = pf."id" AND ps."visibility" = 'public' AND lower(ps."name") = ${ctx.tech.toLowerCase()})` : Prisma.empty}`;
  },

  job: (ctx) => {
    if (ctx.level) return null;
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.includes("enrolled") || ctx.personal.includes("workspace"))
      return null;
    const savedOnly = ctx.personal.includes("saved");
    return Prisma.sql`
      SELECT 'job'::text AS type, j."id", j."title",
        j."description", left(j."description", 180) AS snippet,
        ('/jobs/' || j."id") AS href,
        ARRAY['Job', o."name", j."location", j."workplaceType", CASE WHEN j."isDemo" THEN 'Demo vacancy (fictional)' ELSE 'Opening' END]::text[] AS meta,
        COALESCE((SELECT array_agg(js."name" ORDER BY js."position")
                  FROM "JobSkill" js WHERE js."jobId" = j."id"), ARRAY[]::text[]) AS tech,
        NULL::text AS level,
        'Aptiverse'::text AS source, j."updatedAt",
        ${scoreExpr("j", ctx.q)} AS score,
        EXISTS (SELECT 1 FROM "SavedJob" s
                WHERE s."jobId" = j."id" AND s."userId" = ${ctx.userId ?? ""}) AS saved,
        FALSE AS enrolled
      FROM "Job" j
      JOIN "Organization" o ON o."id" = j."organizationId"
      WHERE j."status" = 'PUBLISHED' AND o."status" = 'active'
        AND (j."deadlineAt" IS NULL OR j."deadlineAt" > now())
        AND ${matchExpr("j", ctx.q)}
        ${dateCond("j", ctx.since)}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM "JobSkill" js WHERE js."jobId" = j."id" AND lower(js."name") = ${ctx.tech.toLowerCase()})` : Prisma.empty}
        ${savedOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "SavedJob" s WHERE s."jobId" = j."id" AND s."userId" = ${ctx.userId ?? ""})` : Prisma.empty}`;
  },

  help_article: (ctx) => {
    if (ctx.level) return null;
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.length > 0) return null;
    return Prisma.sql`
      SELECT 'help_article'::text AS type, ha."id", ha."title",
        ha."summary" AS description, left(ha."summary", 180) AS snippet,
        ('/info/' || ha."slug") AS href,
        ARRAY['Help', hc."title"]::text[] AS meta,
        COALESCE((SELECT array_agg(ht."name") FROM "HelpArticleTag" hat
                  JOIN "HelpTag" ht ON ht."id" = hat."tagId"
                  WHERE hat."articleId" = ha."id"), ARRAY[]::text[]) AS tech,
        NULL::text AS level,
        'Aptiverse'::text AS source, ha."updatedAt",
        ${scoreExpr("ha", ctx.q)} AS score,
        FALSE AS saved, FALSE AS enrolled
      FROM "HelpArticle" ha
      JOIN "HelpCategory" hc ON hc."id" = ha."categoryId"
      WHERE ha."status" = 'PUBLISHED' AND hc."status" = 'active'
        AND ${matchExpr("ha", ctx.q)}
        ${dateCond("ha", ctx.since)}`;
  },

  discussion: (ctx) => {
    if (ctx.level) return null;
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.length > 0) return null;
    return Prisma.sql`
      SELECT 'discussion'::text AS type, dt."id", dt."title",
        dt."summary" AS description, left(dt."summary", 180) AS snippet,
        ('/community/' || dt."slug") AS href,
        ARRAY['Discussion', dt."type", dc."name"]::text[] AS meta,
        COALESCE((SELECT array_agg(ct."name" ORDER BY dtt."position")
                  FROM "DiscussionThreadTag" dtt
                  JOIN "CommunityTag" ct ON ct."id" = dtt."tagId"
                  WHERE dtt."threadId" = dt."id"), ARRAY[]::text[]) AS tech,
        NULL::text AS level,
        'Aptiverse'::text AS source, dt."updatedAt",
        ${scoreExpr("dt", ctx.q)} AS score,
        FALSE AS saved, FALSE AS enrolled
      FROM "DiscussionThread" dt
      JOIN "DiscussionCategory" dc ON dc."id" = dt."categoryId"
      WHERE dt."status" IN ('published', 'archived') AND dt."restricted" = FALSE AND dt."cohortId" IS NULL
        AND ${matchExpr("dt", ctx.q)}
        ${dateCond("dt", ctx.since)}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM "DiscussionThreadTag" dtt JOIN "CommunityTag" ct ON ct."id" = dtt."tagId" WHERE dtt."threadId" = dt."id" AND lower(ct."name") = ${ctx.tech.toLowerCase()})` : Prisma.empty}`;
  },

  research_paper: (ctx) => {
    if (ctx.level) return null;
    if (ctx.personal.includes("enrolled") || ctx.personal.includes("workspace"))
      return null;
    const savedOnly = ctx.personal.includes("saved");
    return Prisma.sql`
      SELECT 'research_paper'::text AS type, rp."id", rp."title",
        coalesce(rp."venue", rp."sourceProvider") AS description,
        left(coalesce(nullif(rp."abstract", ''), rp."title"), 180) AS snippet,
        ('/research/papers/' || rp."id") AS href,
        ARRAY['Research Paper', rp."type", coalesce(rp."year"::text, ''), rp."oaStatus"]::text[] AS meta,
        rp."keywords" AS tech, NULL::text AS level,
        rp."sourceProvider" AS source, rp."updatedAt",
        ${scoreExpr("rp", ctx.q)} AS score,
        EXISTS (SELECT 1 FROM "UserPaper" up
                WHERE up."paperId" = rp."id" AND up."userId" = ${ctx.userId ?? ""}) AS saved,
        FALSE AS enrolled
      FROM "ResearchPaper" rp
      WHERE rp."status" = 'published'
        AND ${matchExpr("rp", ctx.q)}
        ${dateCond("rp", ctx.since)}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM unnest(rp."keywords") kw WHERE lower(kw) = ${ctx.tech.toLowerCase()})` : Prisma.empty}
        ${ctx.source && ctx.source !== "Aptiverse" ? Prisma.sql`AND rp."sourceProvider" = ${ctx.source}` : Prisma.empty}
        ${savedOnly ? Prisma.sql`AND EXISTS (SELECT 1 FROM "UserPaper" up WHERE up."paperId" = rp."id" AND up."userId" = ${ctx.userId ?? ""})` : Prisma.empty}`;
  },

  // Private: owner-scoped in SQL; never built for guests.
  note: (ctx) => {
    if (!ctx.userId) return null;
    if (ctx.level) return null;
    if (ctx.source && ctx.source !== "Aptiverse") return null;
    if (ctx.personal.includes("saved") || ctx.personal.includes("enrolled"))
      return null;
    return Prisma.sql`
      SELECT 'note'::text AS type, n."id", n."title",
        coalesce(n."notebook", 'My Workspace') AS description,
        coalesce(n."notebook", 'My Workspace') AS snippet,
        '/workspace'::text AS href,
        ARRAY['My Workspace', coalesce(n."notebook", 'Notes'), 'Private']::text[] AS meta,
        n."tags" AS tech, NULL::text AS level,
        'Aptiverse'::text AS source, n."updatedAt",
        ${scoreExpr("n", ctx.q)} AS score,
        FALSE AS saved, FALSE AS enrolled
      FROM "Note" n
      WHERE n."userId" = ${ctx.userId} AND n."deletedAt" IS NULL
        AND ${matchExpr("n", ctx.q)}
        ${dateCond("n", ctx.since)}
        ${ctx.tech ? Prisma.sql`AND EXISTS (SELECT 1 FROM unnest(n."tags") tag WHERE lower(tag) = ${ctx.tech.toLowerCase()})` : Prisma.empty}`;
  },
};

function buildUnion(
  params: SearchParams,
  types: SearchType[],
): Prisma.Sql | null {
  const ctx: BranchContext = {
    q: normalizeQuery(params.q),
    level: params.level,
    tech: params.tech,
    source: params.source,
    since: params.dateDays
      ? new Date(Date.now() - params.dateDays * 86_400_000)
      : null,
    personal: params.personal,
    userId: params.userId,
  };
  const branches = types
    .map((t) => SEARCHABLE_TYPES[t](ctx))
    .filter((b): b is Prisma.Sql => b !== null);
  if (branches.length === 0) return null;
  return Prisma.join(branches, " UNION ALL ");
}

export interface SearchOutcome {
  results: SearchResultRow[];
  total: number;
  /** Count per type for the same query/filters, ignoring the type filter. */
  facets: Record<SearchType, number>;
}

export async function search(params: SearchParams): Promise<SearchOutcome> {
  const facets: Record<SearchType, number> = {
    learning_path: 0,
    topic: 0,
    resource: 0,
    task: 0,
    note: 0,
    project: 0,
    profile: 0,
    job: 0,
    help_article: 0,
    discussion: 0,
    research_paper: 0,
  };
  const facetUnion = buildUnion(params, [...SEARCH_TYPES]);
  if (facetUnion) {
    const rows = await db.$queryRaw<{ type: SearchType; count: bigint }[]>(
      Prisma.sql`SELECT type, count(*)::bigint AS count FROM (${facetUnion}) u GROUP BY type`,
    );
    for (const r of rows) facets[r.type] = Number(r.count);
  }

  const union = buildUnion(params, params.types);
  if (!union) return { results: [], total: 0, facets };
  const total = params.types.reduce((a, t) => a + facets[t], 0);

  const order =
    params.sort === "title"
      ? Prisma.sql`title ASC, type ASC, id ASC`
      : params.sort === "newest"
        ? Prisma.sql`"updatedAt" DESC, title ASC, id ASC`
        : Prisma.sql`score DESC, "updatedAt" DESC, title ASC, type ASC, id ASC`;

  const results = await db.$queryRaw<SearchResultRow[]>(
    Prisma.sql`SELECT * FROM (${union}) u ORDER BY ${order}
               LIMIT ${params.limit} OFFSET ${params.offset}`,
  );
  return {
    results: results.map((r) => ({ ...r, score: Number(r.score) })),
    total,
    facets,
  };
}

/** Prefix suggestions from real titles (public) — bounded, deterministic. */
export async function titleSuggestions(q: string, limit: number) {
  const prefix = `${normalizeQuery(q)}%`;
  const contains = `%${normalizeQuery(q)}%`;
  return db.$queryRaw<{ type: SearchType; title: string; href: string }[]>(
    Prisma.sql`
      SELECT type, title, href FROM (
        SELECT 'learning_path'::text AS type, title, ('/learn/' || slug) AS href,
               CASE WHEN lower(title) LIKE ${prefix} THEN 0 ELSE 1 END AS rank
        FROM "LearningPath" WHERE status <> 'draft' AND lower(title) LIKE ${contains}
        UNION ALL
        SELECT 'topic', t.title, ('/learn/' || p.slug || '/' || t.slug),
               CASE WHEN lower(t.title) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "Topic" t JOIN "LearningPath" p ON p.id = t."pathId"
        WHERE t.status = 'live' AND lower(t.title) LIKE ${contains}
        UNION ALL
        SELECT 'resource', title, '/library',
               CASE WHEN lower(title) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "Resource" WHERE status = 'curated' AND lower(title) LIKE ${contains}
        UNION ALL
        SELECT 'task', title, ('/tasks/' || lower(id)),
               CASE WHEN lower(title) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "ContributionTask" WHERE status = 'available' AND lower(title) LIKE ${contains}
        UNION ALL
        SELECT 'project', title, ('/projects/' || slug),
               CASE WHEN lower(title) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "Project" WHERE status = 'published' AND visibility = 'public' AND lower(title) LIKE ${contains}
        UNION ALL
        SELECT 'job', j.title, ('/jobs/' || j.id), CASE WHEN lower(j.title) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "Job" j WHERE j.status = 'PUBLISHED' AND (j."deadlineAt" IS NULL OR j."deadlineAt" > now()) AND lower(j.title) LIKE ${contains}
        UNION ALL
        SELECT 'discussion', dt.title, ('/community/' || dt.slug),
               CASE WHEN lower(dt.title) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "DiscussionThread" dt
        WHERE dt.status IN ('published', 'archived') AND dt.restricted = FALSE AND dt."cohortId" IS NULL
          AND lower(dt.title) LIKE ${contains}
        UNION ALL
        SELECT 'research_paper', rp.title, ('/research/papers/' || rp.id),
               CASE WHEN lower(rp.title) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "ResearchPaper" rp
        WHERE rp.status = 'published' AND lower(rp.title) LIKE ${contains}
        UNION ALL
        SELECT 'profile', coalesce(pf."publishedDisplayName", up."handle"),
               ('/p/' || up."handle"),
               CASE WHEN lower(coalesce(pf."publishedDisplayName",'')) LIKE ${prefix} THEN 0 ELSE 1 END
        FROM "Portfolio" pf
        JOIN "UserProfile" up ON up."userId" = pf."userId"
        JOIN "User" u ON u."id" = pf."userId"
        WHERE pf."status" = 'published' AND pf."visibility" = 'public'
          AND up."visibility" = 'public' AND up."restricted" = FALSE
          AND up."handle" IS NOT NULL AND u."banned" = FALSE
          AND NOT EXISTS (SELECT 1 FROM "PrivacyPreference" pp WHERE pp."userId" = pf."userId" AND pp."searchDiscoverable" = FALSE)
          AND NOT EXISTS (SELECT 1 FROM "AccountLifecycle" al WHERE al."userId" = pf."userId" AND al."state" <> 'active')
          AND (lower(coalesce(pf."publishedDisplayName",'')) LIKE ${contains}
               OR lower(up."handle") LIKE ${contains})
      ) s ORDER BY rank ASC, title ASC LIMIT ${limit}`,
  );
}

export const TRENDING_MIN_COUNT = 3;
export const TRENDING_WINDOW_DAYS = 7;

export async function trendingQueries(limit: number) {
  const since = new Date(Date.now() - TRENDING_WINDOW_DAYS * 86_400_000);
  const rows = await db.searchEventDaily.groupBy({
    by: ["normalizedQuery"],
    where: { day: { gte: since } },
    _sum: { searchCount: true },
    _max: { query: true },
    having: { searchCount: { _sum: { gte: TRENDING_MIN_COUNT } } },
    orderBy: { _sum: { searchCount: "desc" } },
    take: limit,
  });
  return rows.map((r) => ({
    query: r._max.query ?? r.normalizedQuery,
    count: r._sum.searchCount ?? 0,
  }));
}

/** Record an intentional search: private history + anonymous aggregate. */
export async function recordSearch(
  userId: string,
  rawQuery: string,
  filters: Prisma.InputJsonValue | undefined,
  resultCount: number | undefined,
) {
  const query = rawQuery.trim();
  const normalized = normalizeQuery(query);
  const now = new Date();
  const day = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const history = await db.$transaction(async (tx) => {
    const h = await tx.searchHistory.upsert({
      where: { userId_normalizedQuery: { userId, normalizedQuery: normalized } },
      update: {
        query,
        filters: filters ?? undefined,
        resultCount: resultCount ?? undefined,
        searchCount: { increment: 1 },
        lastSearchedAt: now,
      },
      create: {
        userId,
        query,
        normalizedQuery: normalized,
        filters: filters ?? undefined,
        resultCount: resultCount ?? undefined,
        lastSearchedAt: now,
      },
    });
    if (!looksSensitive(normalized)) {
      await tx.searchEventDaily.upsert({
        where: { normalizedQuery_day: { normalizedQuery: normalized, day } },
        update: { query, searchCount: { increment: 1 } },
        create: { normalizedQuery: normalized, query, day },
      });
    }
    return h;
  });
  return history;
}
