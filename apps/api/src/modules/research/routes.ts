// B13 Research / Papers API (P13). Base /api/v1/research.
// Canonical paper metadata is shared and public (published only);
// every workspace surface (library, documents, annotations, notebook,
// citations, analytics) is private to the owner and scoped in-query.
// External discovery results are labelled by provider and never
// persisted until an explicit import confirm. No publisher full text
// is fetched; uploaded PDFs are owner-private. Legacy papers stub
// paths (/api/v1/papers/:id...) are served by the same handlers.
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Router, type Request } from "express";
import express from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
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
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { parse, publicId, toCsv } from "../admin/shared.js";
import { audit } from "../audit/core.js";
import {
  actorOf,
  requirePermission,
  withAdminActor,
} from "../authorization/core.js";
import { assertCanParticipate } from "../community/service.js";
import { slugifyTitle } from "../community/core.js";
import { safeText } from "../help/core.js";
import { CATEGORY_PRIORITY } from "../moderation/taxonomy.js";
import { localMediaStorage, newStorageKey } from "../portfolio/media.js";
import {
  ANNOTATION_KINDS,
  CITATION_STYLES,
  LIBRARY_STATUSES,
  MAX_BULK_IMPORT,
  MAX_IMPORT_TEXT_BYTES,
  OA_STATUSES,
  PAPER_TYPES,
  PROVIDERS,
  bibtexToPaper,
  citationKeyFor,
  cleanIdentifiers,
  emptyPaper,
  formatCitation,
  normalizeArxivId,
  normalizeDoi,
  normalizeOpenAlexId,
  paperToBibtex,
  paperToCslJson,
  paperToRis,
  parseBibtex,
  parseRis,
  type NormalizedPaper,
  type Provider,
} from "./core.js";
import {
  PROVIDER_ATTRIBUTION,
  providerClient,
  providerConfigFromEnv,
  providerStatuses,
} from "./providers.js";
import {
  assertCanManageScope,
  assertCollectionReadable,
  findMatch,
  loadPaper,
  loadPublicPaper,
  paperDto,
  paperInclude,
  persistPaper,
  recordResearchActivity,
  relatedPapers,
  rowToNormalized,
  type PaperRow,
} from "./service.js";

export const router = Router();
const B = "/api/v1/research";
const writeLimit = createRateLimiter({
  name: "research-write",
  windowMs: 15 * 60_000,
  max: 300,
});
const providerLimit = createRateLimiter({
  name: "research-provider",
  windowMs: 15 * 60_000,
  max: 120,
});
const rawUpload = express.raw({
  type: () => true,
  limit: env.RESEARCH_DOCUMENT_MAX_BYTES,
});

const idParam = (req: Request, name = "id") => String(req.params[name]);
const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

function requireFullAccount(req: Request): string {
  if (!req.user) throw new ForbiddenError("ACCOUNT_REQUIRED", "Sign in first.");
  if (req.user.isAnonymous) {
    throw new ForbiddenError(
      "ACCOUNT_REQUIRED",
      "Create a full account to use the research workspace.",
    );
  }
  return req.user.id;
}

const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

function pageMeta(total: number, limit: number, offset: number) {
  return { total, limit, offset, hasMore: offset + limit < total };
}

// ---------------------------------------------------------------------------
// Catalogue (local, FTS) + paper detail
// ---------------------------------------------------------------------------

const catalogueQuery = pageSchema.extend({
  q: z.string().max(200).optional().default(""),
  yearFrom: z.coerce.number().int().min(1000).max(2100).optional(),
  yearTo: z.coerce.number().int().min(1000).max(2100).optional(),
  type: z.enum(PAPER_TYPES).optional(),
  oaStatus: z.enum(OA_STATUSES).optional(),
  topic: z.string().max(80).optional(),
  author: z.string().max(120).optional(),
  sort: z
    .enum(["relevance", "newest", "oldest", "citations", "title"])
    .default("relevance"),
});

router.get(
  `${B}/papers`,
  optionalAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const query = parse(catalogueQuery, req.query);
    const q = query.q.trim().toLowerCase();
    // FTS id selection (published canonical metadata only), then Prisma
    // filters/pagination over that bounded id set.
    let ftsIds: string[] | null = null;
    if (q) {
      const rows = await db.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "ResearchPaper"
        WHERE "status" = 'published'
          AND (
            "searchVector" @@ websearch_to_tsquery('english', ${q})
            OR lower("title") LIKE ${`%${q}%`}
            OR similarity("title", ${q}) > 0.3
          )
        ORDER BY ts_rank("searchVector", websearch_to_tsquery('english', ${q})) DESC
        LIMIT 500`;
      ftsIds = rows.map((r) => r.id);
    }
    const where: Prisma.ResearchPaperWhereInput = {
      status: "published",
      ...(ftsIds ? { id: { in: ftsIds } } : {}),
      ...(query.yearFrom || query.yearTo
        ? {
            year: {
              ...(query.yearFrom ? { gte: query.yearFrom } : {}),
              ...(query.yearTo ? { lte: query.yearTo } : {}),
            },
          }
        : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.oaStatus ? { oaStatus: query.oaStatus } : {}),
      ...(query.topic
        ? { topics: { some: { topic: { slug: query.topic } } } }
        : {}),
      ...(query.author
        ? {
            authors: {
              some: {
                author: {
                  name: { contains: query.author, mode: "insensitive" },
                },
              },
            },
          }
        : {}),
    };
    const orderBy: Prisma.ResearchPaperOrderByWithRelationInput[] =
      query.sort === "newest"
        ? [{ year: "desc" }, { createdAt: "desc" }]
        : query.sort === "oldest"
          ? [{ year: "asc" }, { createdAt: "asc" }]
          : query.sort === "citations"
            ? [{ citationCount: "desc" }, { title: "asc" }]
            : query.sort === "title"
              ? [{ title: "asc" }]
              : [{ citationCount: "desc" }, { updatedAt: "desc" }];
    const [total, rows] = await Promise.all([
      db.researchPaper.count({ where }),
      db.researchPaper.findMany({
        where,
        include: paperInclude,
        orderBy,
        take: query.limit,
        skip: query.offset,
      }),
    ]);
    let items = (rows as PaperRow[]).map(paperDto);
    if (q && query.sort === "relevance" && ftsIds) {
      const rank = new Map(ftsIds.map((id, i) => [id, i]));
      items = items.sort(
        (a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999),
      );
    }
    res.json({ items, meta: pageMeta(total, query.limit, query.offset) });
  }),
);

async function paperDetail(req: Request) {
  const paper = await loadPublicPaper(idParam(req));
  const userId = req.user?.id ?? null;
  const [library, documents, annotationCount, notebook, discussionCount] =
    await Promise.all([
      userId
        ? db.userPaper.findUnique({
            where: { userId_paperId: { userId, paperId: paper.id } },
          })
        : Promise.resolve(null),
      userId
        ? db.researchDocument.findMany({
            where: { ownerId: userId, paperId: paper.id },
            orderBy: { version: "desc" },
            select: {
              id: true, fileName: true, mimeType: true, fileSize: true,
              checksum: true, pageCount: true, version: true, createdAt: true,
            },
          })
        : Promise.resolve([]),
      userId
        ? db.researchAnnotation.count({
            where: { userId, paperId: paper.id },
          })
        : Promise.resolve(0),
      userId
        ? db.researchNotebook.findUnique({
            where: { userId_paperId: { userId, paperId: paper.id } },
            select: { revision: true, updatedAt: true },
          })
        : Promise.resolve(null),
      db.discussionThread.count({
        where: {
          researchPaperId: paper.id,
          status: { in: ["published", "archived"] },
          restricted: false,
        },
      }),
    ]);
  return {
    item: paperDto(paper),
    workspace: userId
      ? {
          library: library ? libraryDto(library) : null,
          documents: documents.map((d) => ({
            ...d,
            createdAt: iso(d.createdAt),
          })),
          annotationCount,
          notebook: notebook
            ? { revision: notebook.revision, updatedAt: iso(notebook.updatedAt) }
            : null,
        }
      : null,
    discussionCount,
  };
}

router.get(
  `${B}/papers/:id`,
  optionalAuth,
  asyncHandler(async (req, res) => {
    res.json(await paperDetail(req));
  }),
);
// Legacy papers-stub path, now real.
router.get(
  "/api/v1/papers/:id",
  optionalAuth,
  asyncHandler(async (req, res) => {
    res.json(await paperDetail(req));
  }),
);

// ---------------------------------------------------------------------------
// Providers + discovery (external, labelled, not persisted)
// ---------------------------------------------------------------------------

router.get(
  `${B}/providers`,
  optionalAuth,
  asyncHandler(async (_req, res) => {
    res.json({ items: providerStatuses(providerConfigFromEnv()) });
  }),
);

const discoverQuery = z.object({
  provider: z.enum(PROVIDERS).default("openalex"),
  q: z.string().trim().min(2).max(300),
  limit: z.coerce.number().int().min(1).max(25).default(10),
  yearFrom: z.coerce.number().int().min(1000).max(2100).optional(),
  yearTo: z.coerce.number().int().min(1000).max(2100).optional(),
  openAccessOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

router.get(
  `${B}/discover`,
  requireAuth,
  providerLimit,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    requireFullAccount(req);
    const query = parse(discoverQuery, req.query);
    const results = await providerClient().discover(
      query.provider as Provider,
      query.q,
      query.limit,
      {
        yearFrom: query.yearFrom,
        yearTo: query.yearTo,
        openAccessOnly: query.openAccessOnly,
      },
    );
    // Label local duplicates without persisting anything.
    const items = [];
    for (const paper of results) {
      const match = await findMatch(db, paper);
      items.push({
        paper,
        source: query.provider,
        attribution: PROVIDER_ATTRIBUTION[query.provider as Provider],
        existingPaperId: match?.paperId ?? null,
        duplicate: match
          ? { kind: match.kind, score: match.score, reason: match.reason }
          : null,
      });
    }
    res.json({
      items,
      provider: query.provider,
      attribution: PROVIDER_ATTRIBUTION[query.provider as Provider],
      persisted: false,
    });
  }),
);

// ---------------------------------------------------------------------------
// Import: preview / confirm / bulk BibTeX+RIS
// ---------------------------------------------------------------------------

const manualPaperSchema = z
  .object({
    title: safeText(500).trim().min(3),
    abstract: safeText(20_000).default(""),
    year: z.number().int().min(1000).max(2100).nullable().optional(),
    venue: safeText(300).nullable().optional(),
    publisher: safeText(300).nullable().optional(),
    volume: z.string().max(40).nullable().optional(),
    issue: z.string().max(40).nullable().optional(),
    pages: z.string().max(40).nullable().optional(),
    type: z.enum(PAPER_TYPES).default("other"),
    language: z.string().max(40).nullable().optional(),
    keywords: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
    authors: z
      .array(
        z.object({
          name: safeText(200).trim().min(1),
          orcid: z.string().max(64).nullable().optional(),
        }),
      )
      .max(100)
      .default([]),
    doi: z.string().max(300).optional(),
    arxivId: z.string().max(100).optional(),
    url: z.string().url().max(2048).optional(),
    license: z.string().max(200).nullable().optional(),
    topics: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  })
  .strict();

function manualToPaper(input: z.infer<typeof manualPaperSchema>): NormalizedPaper {
  const identifiers = cleanIdentifiers([
    ...(input.doi ? [{ kind: "DOI" as const, value: input.doi }] : []),
    ...(input.arxivId ? [{ kind: "ARXIV" as const, value: input.arxivId }] : []),
  ]);
  if (input.doi && !identifiers.some((i) => i.kind === "DOI")) {
    throw new ValidationError("INVALID_DOI", "That DOI is not valid.");
  }
  if (input.arxivId && !identifiers.some((i) => i.kind === "ARXIV")) {
    throw new ValidationError("INVALID_ARXIV_ID", "That arXiv id is not valid.");
  }
  const locations = input.url
    ? [{
        url: input.url, kind: "LANDING" as const, license: input.license ?? null,
        isOpenAccess: false, source: "manual",
      }]
    : [];
  const paper = emptyPaper({
    title: input.title,
    abstract: input.abstract,
    year: input.year ?? null,
    venue: input.venue ?? null,
    publisher: input.publisher ?? null,
    volume: input.volume ?? null,
    issue: input.issue ?? null,
    pages: input.pages ?? null,
    type: input.type,
    language: input.language ?? null,
    keywords: input.keywords,
    license: input.license ?? null,
    sourceProvider: "manual",
    sourceUrl: input.url ?? null,
    authors: input.authors.map((a) => ({ name: a.name, orcid: a.orcid ?? null })),
    identifiers,
    locations,
    topics: input.topics,
  });
  paper.oaStatus = locations.length ? "EXTERNAL_ACCESS" : "METADATA_ONLY";
  return paper;
}

const importPreviewSchema = z
  .object({
    doi: z.string().max(300).optional(),
    arxivId: z.string().max(100).optional(),
    provider: z.enum(PROVIDERS).optional(),
    providerId: z.string().max(300).optional(),
    url: z.string().url().max(2048).optional(),
    manual: manualPaperSchema.optional(),
    bibtex: z.string().max(MAX_IMPORT_TEXT_BYTES).optional(),
    ris: z.string().max(MAX_IMPORT_TEXT_BYTES).optional(),
  })
  .strict()
  .refine(
    (v) =>
      [v.doi, v.arxivId, v.providerId, v.url, v.manual, v.bibtex, v.ris].filter(
        Boolean,
      ).length === 1,
    "Provide exactly one import source.",
  );

const ALLOWED_IMPORT_HOSTS = new Set([
  "doi.org",
  "dx.doi.org",
  "arxiv.org",
  "www.arxiv.org",
  "openalex.org",
  "www.semanticscholar.org",
  "semanticscholar.org",
]);

/** Resolve an import request to a normalized paper. URLs are parsed
 *  against an allowlist and resolved via provider APIs — the URL
 *  itself is never fetched (no SSRF surface). */
async function resolveImport(
  input: z.infer<typeof importPreviewSchema>,
): Promise<{ paper: NormalizedPaper; source: string }> {
  const client = providerClient();
  if (input.manual) return { paper: manualToPaper(input.manual), source: "manual" };
  if (input.bibtex) {
    const { records, errors } = parseBibtex(input.bibtex, 1);
    if (!records.length) {
      throw new ValidationError(
        "INVALID_BIBTEX",
        errors[0]?.message ?? "No BibTeX entry found.",
      );
    }
    return { paper: bibtexToPaper(records[0]), source: "bibtex" };
  }
  if (input.ris) {
    const { records, errors } = parseRis(input.ris, 1);
    if (!records.length) {
      throw new ValidationError(
        "INVALID_RIS",
        errors[0]?.message ?? "No RIS record found.",
      );
    }
    return { paper: records[0], source: "ris" };
  }
  if (input.doi) {
    const doi = normalizeDoi(input.doi);
    if (!doi) throw new ValidationError("INVALID_DOI", "That DOI is not valid.");
    return { paper: await client.crossrefByDoi(doi), source: "crossref" };
  }
  if (input.arxivId) {
    const arxivId = normalizeArxivId(input.arxivId);
    if (!arxivId) {
      throw new ValidationError("INVALID_ARXIV_ID", "That arXiv id is not valid.");
    }
    return { paper: await client.arxivById(arxivId), source: "arxiv" };
  }
  if (input.providerId) {
    const provider = (input.provider ?? "openalex") as Provider;
    if (provider === "openalex") {
      return { paper: await client.openalexById(input.providerId), source: provider };
    }
    if (provider === "semantic-scholar") {
      return {
        paper: await client.semanticScholarById(input.providerId),
        source: provider,
      };
    }
    if (provider === "crossref") {
      return { paper: await client.crossrefByDoi(input.providerId), source: provider };
    }
    return { paper: await client.arxivById(input.providerId), source: provider };
  }
  if (input.url) {
    const url = new URL(input.url);
    if (!ALLOWED_IMPORT_HOSTS.has(url.hostname.toLowerCase())) {
      throw new ValidationError(
        "URL_NOT_ALLOWED",
        "Only doi.org, arxiv.org, openalex.org and semanticscholar.org URLs can be imported.",
      );
    }
    const host = url.hostname.toLowerCase();
    if (host.includes("doi.org")) {
      const doi = normalizeDoi(url.pathname.slice(1));
      if (!doi) throw new ValidationError("INVALID_DOI", "No DOI in that URL.");
      return { paper: await client.crossrefByDoi(doi), source: "crossref" };
    }
    if (host.includes("arxiv.org")) {
      const arxivId = normalizeArxivId(input.url);
      if (!arxivId) {
        throw new ValidationError("INVALID_ARXIV_ID", "No arXiv id in that URL.");
      }
      return { paper: await client.arxivById(arxivId), source: "arxiv" };
    }
    if (host.includes("openalex.org")) {
      const wid = normalizeOpenAlexId(url.pathname.slice(1));
      if (!wid) throw new ValidationError("INVALID_PROVIDER_ID", "No OpenAlex id in that URL.");
      return { paper: await client.openalexById(wid), source: "openalex" };
    }
    const s2Id = url.pathname.split("/").filter(Boolean).pop() ?? "";
    return { paper: await client.semanticScholarById(s2Id), source: "semantic-scholar" };
  }
  throw new ValidationError("INVALID_IMPORT", "No import source provided.");
}

router.post(
  `${B}/import/preview`,
  requireAuth,
  providerLimit,
  writeLimit,
  asyncHandler(async (req, res) => {
    requireFullAccount(req);
    const body = parse(importPreviewSchema, req.body);
    const { paper, source } = await resolveImport(body);
    if (!paper.title.trim()) {
      throw new ValidationError(
        "PROVIDER_BAD_RESPONSE",
        "That record has no title and cannot be imported.",
      );
    }
    const match = await findMatch(db, paper);
    res.json({
      item: paper,
      source,
      attribution:
        source in PROVIDER_ATTRIBUTION
          ? PROVIDER_ATTRIBUTION[source as Provider]
          : null,
      duplicate: match
        ? {
            paperId: match.paperId,
            kind: match.kind,
            score: match.score,
            reason: match.reason,
          }
        : null,
      persisted: false,
    });
  }),
);

const normalizedPaperSchema = z
  .object({
    title: safeText(1000).trim().min(3),
    abstract: safeText(50_000).default(""),
    year: z.number().int().min(1000).max(2100).nullable().default(null),
    publishedDate: z.string().max(40).nullable().default(null),
    venue: safeText(500).nullable().default(null),
    publisher: safeText(500).nullable().default(null),
    volume: z.string().max(60).nullable().default(null),
    issue: z.string().max(60).nullable().default(null),
    pages: z.string().max(60).nullable().default(null),
    type: z.enum(PAPER_TYPES).default("other"),
    language: z.string().max(60).nullable().default(null),
    keywords: z.array(z.string().max(120)).max(50).default([]),
    citationCount: z.number().int().min(0).nullable().default(null),
    citationSource: z.string().max(60).nullable().default(null),
    oaStatus: z.enum(OA_STATUSES).default("UNKNOWN"),
    license: z.string().max(300).nullable().default(null),
    sourceProvider: z.string().max(60).default("manual"),
    sourceUrl: z.string().url().max(2048).nullable().default(null),
    authors: z
      .array(
        z.object({
          name: safeText(300).trim().min(1),
          orcid: z.string().max(64).nullable().default(null),
        }),
      )
      .max(200)
      .default([]),
    identifiers: z
      .array(
        z.object({
          kind: z.enum([
            "DOI", "ARXIV", "OPENALEX", "SEMANTIC_SCHOLAR", "PMID", "ISBN", "URL",
          ]),
          value: z.string().max(500),
        }),
      )
      .max(20)
      .default([]),
    locations: z
      .array(
        z.object({
          url: z.string().url().max(2048),
          kind: z.enum(["LANDING", "PDF"]),
          license: z.string().max(300).nullable().default(null),
          isOpenAccess: z.boolean().default(false),
          source: z.string().max(60).default(""),
        }),
      )
      .max(20)
      .default([]),
    topics: z.array(z.string().max(160)).max(20).default([]),
  })
  .strict();

const importConfirmSchema = z
  .object({
    paper: normalizedPaperSchema,
    reusePaperId: z.string().max(100).optional(),
    addToLibrary: z.boolean().default(true),
    libraryStatus: z.enum(LIBRARY_STATUSES).default("TO_READ"),
    collectionId: z.string().max(100).optional(),
  })
  .strict();

async function addToLibrary(
  tx: Prisma.TransactionClient,
  userId: string,
  paper: PaperRow,
  status: string,
) {
  const row = await tx.userPaper.upsert({
    where: { userId_paperId: { userId, paperId: paper.id } },
    update: {},
    create: {
      userId,
      paperId: paper.id,
      status,
      completedAt: status === "COMPLETED" ? new Date() : null,
    },
  });
  await recordResearchActivity(tx, {
    userId,
    type: "research_paper_saved",
    paperId: paper.id,
    title: paper.title,
    idempotencyKey: `research_paper_saved:${paper.id}`,
  });
  return row;
}

router.post(
  `${B}/import/confirm`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(importConfirmSchema, req.body);
    const candidate = body.paper as NormalizedPaper;
    candidate.identifiers = cleanIdentifiers(candidate.identifiers);
    const result = await db.$transaction(async (tx) => {
      const persisted = await persistPaper(tx, candidate, {
        reusePaperId: body.reusePaperId,
      });
      let library = null;
      if (body.addToLibrary) {
        library = await addToLibrary(
          tx, userId, persisted.paper, body.libraryStatus,
        );
      }
      if (body.collectionId) {
        const collection = await tx.researchCollection.findUnique({
          where: { id: body.collectionId },
        });
        if (!collection || collection.ownerId !== userId) {
          throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
        }
        const count = await tx.researchCollectionItem.count({
          where: { collectionId: collection.id },
        });
        await tx.researchCollectionItem.upsert({
          where: {
            collectionId_paperId: {
              collectionId: collection.id,
              paperId: persisted.paper.id,
            },
          },
          update: {},
          create: {
            collectionId: collection.id,
            paperId: persisted.paper.id,
            position: count,
          },
        });
      }
      return { ...persisted, library };
    });
    res.status(result.created ? 201 : 200).json({
      item: paperDto(result.paper),
      created: result.created,
      reused: !result.created,
      duplicate: result.match
        ? {
            paperId: result.match.paperId,
            kind: result.match.kind,
            score: result.match.score,
            reason: result.match.reason,
          }
        : null,
      library: result.library ? libraryDto(result.library) : null,
    });
  }),
);

const bulkImportSchema = z
  .object({
    text: z.string().min(1).max(MAX_IMPORT_TEXT_BYTES),
    mode: z.enum(["preview", "commit"]).default("preview"),
    addToLibrary: z.boolean().default(true),
  })
  .strict();

function bulkHandler(format: "bibtex" | "ris") {
  return asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(bulkImportSchema, req.body);
    const parsed =
      format === "bibtex"
        ? (() => {
            const r = parseBibtex(body.text, MAX_BULK_IMPORT);
            return {
              records: r.records.map(bibtexToPaper),
              errors: r.errors,
            };
          })()
        : parseRis(body.text, MAX_BULK_IMPORT);
    if (body.mode === "preview") {
      const items = [];
      for (const [index, paper] of parsed.records.entries()) {
        const match = await findMatch(db, paper);
        items.push({
          index,
          paper,
          duplicate: match
            ? { paperId: match.paperId, kind: match.kind, score: match.score }
            : null,
        });
      }
      res.json({ items, errors: parsed.errors, persisted: false });
      return;
    }
    const results: Array<Record<string, unknown>> = [];
    for (const [index, paper] of parsed.records.entries()) {
      try {
        const persisted = await db.$transaction(async (tx) => {
          const p = await persistPaper(tx, paper);
          if (body.addToLibrary) {
            await addToLibrary(tx, userId, p.paper, "TO_READ");
          }
          return p;
        });
        results.push({
          index,
          paperId: persisted.paper.id,
          created: persisted.created,
          title: persisted.paper.title,
        });
      } catch (err) {
        results.push({
          index,
          error:
            err instanceof Error ? err.message : "Import failed for this record.",
        });
      }
    }
    res.json({ items: results, errors: parsed.errors, persisted: true });
  });
}

router.post(`${B}/import/bibtex`, requireAuth, writeLimit, bulkHandler("bibtex"));
router.post(`${B}/import/ris`, requireAuth, writeLimit, bulkHandler("ris"));

// ---------------------------------------------------------------------------
// Library (private)
// ---------------------------------------------------------------------------

type UserPaperRow = Prisma.UserPaperGetPayload<Record<string, never>>;

function libraryDto(row: UserPaperRow) {
  return {
    id: row.id,
    paperId: row.paperId,
    status: row.status,
    favorite: row.favorite,
    tags: row.tags,
    lastPage: row.lastPage,
    lastPosition: row.lastPosition,
    openedAt: iso(row.openedAt),
    completedAt: iso(row.completedAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

const libraryQuery = pageSchema.extend({
  status: z.enum(LIBRARY_STATUSES).optional(),
  favorite: z.enum(["true", "false"]).optional().transform((v) => v === "true"),
  tag: z.string().max(80).optional(),
  q: z.string().max(200).optional(),
});

async function libraryList(
  userId: string,
  query: z.infer<typeof libraryQuery>,
  order: "updated" | "opened" | "completed",
) {
  const where: Prisma.UserPaperWhereInput = {
    userId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.favorite ? { favorite: true } : {}),
    ...(query.tag ? { tags: { has: query.tag } } : {}),
    ...(query.q
      ? { paper: { title: { contains: query.q, mode: "insensitive" } } }
      : {}),
    ...(order === "opened" ? { openedAt: { not: null } } : {}),
    ...(order === "completed" ? { status: "COMPLETED" } : {}),
  };
  const orderBy: Prisma.UserPaperOrderByWithRelationInput =
    order === "opened"
      ? { openedAt: "desc" }
      : order === "completed"
        ? { completedAt: "desc" }
        : { updatedAt: "desc" };
  const [total, rows] = await Promise.all([
    db.userPaper.count({ where }),
    db.userPaper.findMany({
      where,
      include: { paper: { include: paperInclude } },
      orderBy,
      take: query.limit,
      skip: query.offset,
    }),
  ]);
  return {
    items: rows.map((r) => ({
      ...libraryDto(r),
      paper: paperDto(r.paper as PaperRow),
    })),
    meta: pageMeta(total, query.limit, query.offset),
  };
}

router.get(
  `${B}/library`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    res.json(await libraryList(userId, parse(libraryQuery, req.query), "updated"));
  }),
);

router.get(
  `${B}/library/recent`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    res.json(await libraryList(userId, parse(libraryQuery, req.query), "opened"));
  }),
);

router.get(
  `${B}/library/completed`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    res.json(
      await libraryList(userId, parse(libraryQuery, req.query), "completed"),
    );
  }),
);

const libraryAddSchema = z
  .object({
    paperId: z.string().min(1).max(100),
    status: z.enum(LIBRARY_STATUSES).default("TO_READ"),
    favorite: z.boolean().default(false),
    tags: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  })
  .strict();

router.post(
  `${B}/library`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(libraryAddSchema, req.body);
    const paper = await loadPublicPaper(body.paperId);
    const row = await db.$transaction(async (tx) => {
      const created = await tx.userPaper.upsert({
        where: { userId_paperId: { userId, paperId: paper.id } },
        update: {},
        create: {
          userId,
          paperId: paper.id,
          status: body.status,
          favorite: body.favorite,
          tags: body.tags,
          completedAt: body.status === "COMPLETED" ? new Date() : null,
        },
      });
      await recordResearchActivity(tx, {
        userId,
        type: "research_paper_saved",
        paperId: paper.id,
        title: paper.title,
        idempotencyKey: `research_paper_saved:${paper.id}`,
      });
      return created;
    });
    res.status(201).json({ item: { ...libraryDto(row), paper: paperDto(paper) } });
  }),
);

const libraryPatchSchema = z
  .object({
    status: z.enum(LIBRARY_STATUSES).optional(),
    favorite: z.boolean().optional(),
    tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
    lastPage: z.number().int().min(1).max(100_000).nullable().optional(),
    lastPosition: z.record(z.string(), z.unknown()).nullable().optional(),
    opened: z.boolean().optional(),
  })
  .strict();

async function patchLibrary(req: Request, progressOnly: boolean) {
  const userId = requireFullAccount(req);
  const paperId = idParam(req, "paperId");
  const body = parse(libraryPatchSchema, req.body);
  const existing = await db.userPaper.findUnique({
    where: { userId_paperId: { userId, paperId } },
    include: { paper: { select: { title: true } } },
  });
  if (!existing) {
    throw new NotFoundError("LIBRARY_ENTRY_NOT_FOUND", "Library entry not found.");
  }
  const data: Prisma.UserPaperUpdateInput = {};
  if (!progressOnly) {
    if (body.status) {
      data.status = body.status;
      data.completedAt =
        body.status === "COMPLETED"
          ? (existing.completedAt ?? new Date())
          : null;
    }
    if (body.favorite !== undefined) data.favorite = body.favorite;
    if (body.tags) data.tags = [...new Set(body.tags)];
  }
  if (body.lastPage !== undefined) data.lastPage = body.lastPage;
  if (body.lastPosition !== undefined) {
    data.lastPosition =
      body.lastPosition === null
        ? Prisma.DbNull
        : (body.lastPosition as Prisma.InputJsonValue);
  }
  if (body.opened || body.lastPage !== undefined) data.openedAt = new Date();
  if (
    progressOnly &&
    body.status === "COMPLETED" &&
    existing.status !== "COMPLETED"
  ) {
    data.status = "COMPLETED";
    data.completedAt = new Date();
  }
  const row = await db.$transaction(async (tx) => {
    const updated = await tx.userPaper.update({
      where: { id: existing.id },
      data,
    });
    if (data.status === "COMPLETED" && existing.status !== "COMPLETED") {
      await recordResearchActivity(tx, {
        userId,
        type: "research_paper_completed",
        paperId,
        title: existing.paper.title,
        idempotencyKey: `research_paper_completed:${paperId}:${updated.completedAt?.getTime() ?? ""}`,
      });
    }
    return updated;
  });
  return { item: libraryDto(row) };
}

router.patch(
  `${B}/library/:paperId`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    res.json(await patchLibrary(req, false));
  }),
);

router.patch(
  `${B}/library/:paperId/progress`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    res.json(await patchLibrary(req, true));
  }),
);

router.delete(
  `${B}/library/:paperId`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const deleted = await db.userPaper.deleteMany({
      where: { userId, paperId: idParam(req, "paperId") },
    });
    if (deleted.count === 0) {
      throw new NotFoundError(
        "LIBRARY_ENTRY_NOT_FOUND",
        "Library entry not found.",
      );
    }
    res.status(204).send();
  }),
);

// ---------------------------------------------------------------------------
// Collections (personal + B14 institution/department/cohort scopes)
// ---------------------------------------------------------------------------

const collectionInclude = {
  items: {
    orderBy: { position: "asc" },
    include: { paper: { include: paperInclude } },
  },
  owner: { select: { id: true, name: true } },
} satisfies Prisma.ResearchCollectionInclude;

type CollectionRow = Prisma.ResearchCollectionGetPayload<{
  include: typeof collectionInclude;
}>;

/** Metadata-only DTO: canonical papers, never private workspace data. */
function collectionDto(row: CollectionRow, includeItems = true) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    visibility: row.visibility,
    scope: row.scope,
    organizationId: row.organizationId,
    departmentId: row.departmentId,
    cohortId: row.cohortId,
    owner: row.owner,
    isDemo: row.isDemo,
    itemCount: row.items.length,
    ...(includeItems
      ? {
          items: row.items
            .filter((i) => i.paper.status === "published")
            .map((i) => ({
              position: i.position,
              addedAt: iso(i.addedAt),
              paper: paperDto(i.paper as PaperRow),
            })),
        }
      : {}),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

async function loadCollection(id: string): Promise<CollectionRow> {
  const row = await db.researchCollection.findUnique({
    where: { id },
    include: collectionInclude,
  });
  if (!row) {
    throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
  }
  return row as CollectionRow;
}

const collectionCreateSchema = z
  .object({
    title: safeText(200).trim().min(2),
    description: safeText(2000).default(""),
    visibility: z.enum(["PRIVATE", "PUBLIC"]).default("PRIVATE"),
    scope: z
      .enum(["PERSONAL", "INSTITUTION", "DEPARTMENT", "COHORT"])
      .default("PERSONAL"),
    organizationId: z.string().max(100).nullable().optional(),
    departmentId: z.string().max(100).nullable().optional(),
    cohortId: z.string().max(100).nullable().optional(),
  })
  .strict()
  .refine(
    (v) =>
      v.scope === "PERSONAL"
        ? !v.organizationId && !v.departmentId && !v.cohortId
        : Boolean(v.organizationId),
    "Scoped collections need organizationId; personal collections take no scope ids.",
  )
  .refine(
    (v) => v.scope !== "DEPARTMENT" || Boolean(v.departmentId),
    "DEPARTMENT scope needs departmentId.",
  )
  .refine(
    (v) => v.scope !== "COHORT" || Boolean(v.cohortId),
    "COHORT scope needs cohortId.",
  );

router.get(
  `${B}/collections`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const query = parse(
      pageSchema.extend({
        scope: z
          .enum(["PERSONAL", "INSTITUTION", "DEPARTMENT", "COHORT"])
          .optional(),
        organizationId: z.string().max(100).optional(),
      }),
      req.query,
    );
    const rows = await db.researchCollection.findMany({
      where: {
        ownerId: userId,
        ...(query.scope ? { scope: query.scope } : {}),
        ...(query.organizationId
          ? { organizationId: query.organizationId }
          : {}),
      },
      include: collectionInclude,
      orderBy: { updatedAt: "desc" },
      take: query.limit,
      skip: query.offset,
    });
    res.json({
      items: (rows as CollectionRow[]).map((r) => collectionDto(r, false)),
      meta: pageMeta(rows.length, query.limit, query.offset),
    });
  }),
);

router.post(
  `${B}/collections`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(collectionCreateSchema, req.body);
    if (body.scope !== "PERSONAL") {
      // Validate department belongs to the org before scope check.
      if (body.departmentId) {
        const dept = await db.department.findUnique({
          where: { id: body.departmentId },
          select: { organizationId: true },
        });
        if (!dept || dept.organizationId !== body.organizationId) {
          throw new NotFoundError("DEPARTMENT_NOT_FOUND", "Department not found.");
        }
      }
      await assertCanManageScope(userId, body);
    }
    const row = await db.researchCollection.create({
      data: {
        ownerId: userId,
        title: body.title,
        description: body.description,
        visibility: body.visibility,
        scope: body.scope,
        organizationId: body.organizationId ?? null,
        departmentId: body.scope === "DEPARTMENT" ? body.departmentId : null,
        cohortId: body.scope === "COHORT" ? body.cohortId : null,
      },
      include: collectionInclude,
    });
    res.status(201).json({ item: collectionDto(row as CollectionRow) });
  }),
);

router.get(
  `${B}/collections/public/:id`,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const row = await loadCollection(idParam(req));
    if (row.visibility !== "PUBLIC") {
      throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
    }
    res.json({ item: collectionDto(row) });
  }),
);

router.get(
  `${B}/collections/:id`,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const row = await loadCollection(idParam(req));
    await assertCollectionReadable(row, req.user?.id ?? null);
    res.json({ item: collectionDto(row) });
  }),
);

async function assertCollectionManageable(
  row: CollectionRow,
  userId: string,
): Promise<void> {
  if (row.ownerId === userId) return;
  if (row.scope !== "PERSONAL") {
    await assertCanManageScope(userId, row);
    return;
  }
  throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
}

const collectionPatchSchema = z
  .object({
    title: safeText(200).trim().min(2).optional(),
    description: safeText(2000).optional(),
    visibility: z.enum(["PRIVATE", "PUBLIC"]).optional(),
  })
  .strict();

router.patch(
  `${B}/collections/:id`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(collectionPatchSchema, req.body);
    const row = await loadCollection(idParam(req));
    await assertCollectionManageable(row, userId);
    const updated = await db.researchCollection.update({
      where: { id: row.id },
      data: body,
      include: collectionInclude,
    });
    res.json({ item: collectionDto(updated as CollectionRow) });
  }),
);

router.delete(
  `${B}/collections/:id`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const row = await loadCollection(idParam(req));
    if (row.ownerId !== userId) {
      throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
    }
    await db.researchCollection.delete({ where: { id: row.id } });
    res.status(204).send();
  }),
);

const collectionItemSchema = z
  .object({ paperId: z.string().min(1).max(100) })
  .strict();

router.post(
  `${B}/collections/:id/items`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(collectionItemSchema, req.body);
    const row = await loadCollection(idParam(req));
    await assertCollectionManageable(row, userId);
    const paper = await loadPublicPaper(body.paperId);
    const item = await db.researchCollectionItem.upsert({
      where: {
        collectionId_paperId: { collectionId: row.id, paperId: paper.id },
      },
      update: {},
      create: {
        collectionId: row.id,
        paperId: paper.id,
        position: row.items.length,
      },
    });
    res.status(201).json({
      item: { position: item.position, paper: paperDto(paper) },
    });
  }),
);

router.delete(
  `${B}/collections/:id/items/:paperId`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const row = await loadCollection(idParam(req));
    await assertCollectionManageable(row, userId);
    const deleted = await db.researchCollectionItem.deleteMany({
      where: { collectionId: row.id, paperId: idParam(req, "paperId") },
    });
    if (deleted.count === 0) {
      throw new NotFoundError("COLLECTION_ITEM_NOT_FOUND", "Item not found.");
    }
    res.status(204).send();
  }),
);

const reorderSchema = z
  .object({ paperIds: z.array(z.string().min(1).max(100)).min(1).max(500) })
  .strict();

router.put(
  `${B}/collections/:id/items/reorder`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(reorderSchema, req.body);
    const row = await loadCollection(idParam(req));
    await assertCollectionManageable(row, userId);
    const existingIds = new Set(row.items.map((i) => i.paperId));
    if (
      body.paperIds.length !== existingIds.size ||
      body.paperIds.some((id) => !existingIds.has(id))
    ) {
      throw new ValidationError(
        "INVALID_REORDER",
        "paperIds must list every collection item exactly once.",
      );
    }
    await db.$transaction(
      body.paperIds.map((paperId, position) =>
        db.researchCollectionItem.update({
          where: { collectionId_paperId: { collectionId: row.id, paperId } },
          data: { position },
        }),
      ),
    );
    const updated = await loadCollection(row.id);
    res.json({ item: collectionDto(updated) });
  }),
);

// ---------------------------------------------------------------------------
// Documents (owner-private PDF uploads)
// ---------------------------------------------------------------------------

function documentDto(row: {
  id: string; paperId: string; fileName: string; mimeType: string;
  fileSize: number; checksum: string; pageCount: number | null;
  version: number; createdAt: Date; updatedAt: Date;
}) {
  return {
    id: row.id,
    paperId: row.paperId,
    fileName: row.fileName,
    mimeType: row.mimeType,
    fileSize: row.fileSize,
    checksum: row.checksum,
    pageCount: row.pageCount,
    version: row.version,
    downloadUrl: `${B}/documents/${row.id}/download`,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

/** Rough page count from /Type /Page markers (best effort, labelled). */
function estimatePdfPages(bytes: Buffer): number | null {
  const text = bytes.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page(?![a-zA-Z])/g);
  return matches && matches.length > 0 ? matches.length : null;
}

router.post(
  `${B}/papers/:id/documents`,
  requireAuth,
  writeLimit,
  sensitiveRateLimit,
  rawUpload,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const paper = await loadPublicPaper(idParam(req));
    const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (bytes.length === 0) {
      throw new ValidationError("DOCUMENT_EMPTY", "Upload is empty.");
    }
    if (bytes.length > env.RESEARCH_DOCUMENT_MAX_BYTES) {
      throw new ValidationError(
        "DOCUMENT_TOO_LARGE",
        `Upload exceeds ${env.RESEARCH_DOCUMENT_MAX_BYTES} bytes.`,
      );
    }
    if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new ValidationError(
        "DOCUMENT_TYPE_NOT_ALLOWED",
        "Only PDF documents are accepted (signature check failed).",
      );
    }
    const rawName = String(req.headers["x-file-name"] ?? "paper.pdf");
    const fileName =
      rawName.replace(/[^\w.\- ]+/g, "").trim().slice(0, 200) || "paper.pdf";
    const checksum = createHash("sha256").update(bytes).digest("hex");
    const storageReference = newStorageKey("pdf");
    await localMediaStorage.put(storageReference, bytes);
    try {
      const row = await db.$transaction(async (tx) => {
        const latest = await tx.researchDocument.findFirst({
          where: { ownerId: userId, paperId: paper.id },
          orderBy: { version: "desc" },
          select: { version: true },
        });
        const created = await tx.researchDocument.create({
          data: {
            paperId: paper.id,
            ownerId: userId,
            storageReference,
            fileName: fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`,
            mimeType: "application/pdf",
            fileSize: bytes.length,
            checksum,
            pageCount: estimatePdfPages(bytes),
            version: (latest?.version ?? 0) + 1,
          },
        });
        // A private upload upgrades METADATA_ONLY papers for the owner
        // view; canonical oaStatus stays evidence-based, so only the
        // library entry is ensured here.
        await tx.userPaper.upsert({
          where: { userId_paperId: { userId, paperId: paper.id } },
          update: {},
          create: { userId, paperId: paper.id, status: "READING" },
        });
        return created;
      });
      res.status(201).json({ item: documentDto(row) });
    } catch (err) {
      await localMediaStorage.delete(storageReference).catch(() => {});
      throw err;
    }
  }),
);

router.get(
  `${B}/papers/:id/documents`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const rows = await db.researchDocument.findMany({
      where: { ownerId: userId, paperId: idParam(req) },
      orderBy: { version: "desc" },
    });
    res.json({ items: rows.map(documentDto) });
  }),
);

async function loadOwnDocument(req: Request) {
  const userId = requireFullAccount(req);
  const row = await db.researchDocument.findUnique({
    where: { id: idParam(req) },
  });
  if (!row || row.ownerId !== userId) {
    throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document not found.");
  }
  return row;
}

router.get(
  `${B}/documents/:id`,
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ item: documentDto(await loadOwnDocument(req)) });
  }),
);

router.get(
  `${B}/documents/:id/download`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const row = await loadOwnDocument(req);
    const bytes = await localMediaStorage.get(row.storageReference);
    if (!bytes) {
      throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document file is unavailable.");
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${row.fileName.replace(/"/g, "")}"`,
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Length", String(bytes.length));
    res.send(bytes);
  }),
);

router.delete(
  `${B}/documents/:id`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const row = await loadOwnDocument(req);
    await db.researchDocument.delete({ where: { id: row.id } });
    await localMediaStorage.delete(row.storageReference).catch(() => {});
    res.status(204).send();
  }),
);

// ---------------------------------------------------------------------------
// Annotations (private)
// ---------------------------------------------------------------------------

const rectSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().min(0).max(1),
    height: z.number().min(0).max(1),
  })
  .strict();

const annotationSchema = z
  .object({
    page: z.number().int().min(1).max(100_000).default(1),
    kind: z.enum(ANNOTATION_KINDS).default("HIGHLIGHT"),
    color: z.string().trim().min(1).max(30).default("yellow"),
    selectedText: safeText(10_000).default(""),
    comment: safeText(10_000).default(""),
    rects: z.array(rectSchema).max(50).default([]),
    textQuote: z
      .object({
        exact: safeText(2000),
        prefix: safeText(500).optional(),
        suffix: safeText(500).optional(),
      })
      .strict()
      .nullable()
      .optional(),
    documentId: z.string().max(100).nullable().optional(),
    documentVersion: z.number().int().min(1).nullable().optional(),
  })
  .strict();

function annotationDto(row: Prisma.ResearchAnnotationGetPayload<Record<string, never>>) {
  return {
    id: row.id,
    paperId: row.paperId,
    documentId: row.documentId,
    documentVersion: row.documentVersion,
    page: row.page,
    kind: row.kind,
    color: row.color,
    selectedText: row.selectedText,
    comment: row.comment,
    rects: row.rects,
    textQuote: row.textQuote,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

async function createAnnotation(req: Request) {
  const userId = requireFullAccount(req);
  const paper = await loadPublicPaper(idParam(req));
  const body = parse(annotationSchema, req.body);
  let documentVersion = body.documentVersion ?? null;
  if (body.documentId) {
    const doc = await db.researchDocument.findUnique({
      where: { id: body.documentId },
      select: { ownerId: true, paperId: true, version: true },
    });
    if (!doc || doc.ownerId !== userId || doc.paperId !== paper.id) {
      throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document not found.");
    }
    documentVersion = doc.version;
  }
  const row = await db.$transaction(async (tx) => {
    const created = await tx.researchAnnotation.create({
      data: {
        userId,
        paperId: paper.id,
        documentId: body.documentId ?? null,
        documentVersion,
        page: body.page,
        kind: body.kind,
        color: body.color,
        selectedText: body.selectedText,
        comment: body.comment,
        rects: body.rects as Prisma.InputJsonValue,
        textQuote:
          body.textQuote === undefined || body.textQuote === null
            ? Prisma.DbNull
            : (body.textQuote as Prisma.InputJsonValue),
      },
    });
    await recordResearchActivity(tx, {
      userId,
      type: "research_annotation_created",
      paperId: paper.id,
      title: paper.title,
      idempotencyKey: `research_annotation_created:${created.id}`,
    });
    return created;
  });
  return { item: annotationDto(row) };
}

router.post(
  `${B}/papers/:id/annotations`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    res.status(201).json(await createAnnotation(req));
  }),
);
// Legacy papers-stub path, now real.
router.post(
  "/api/v1/papers/:id/annotations",
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    res.status(201).json(await createAnnotation(req));
  }),
);

const annotationQuery = pageSchema.extend({
  page: z.coerce.number().int().min(1).optional(),
  kind: z.enum(ANNOTATION_KINDS).optional(),
  color: z.string().max(30).optional(),
  q: z.string().max(200).optional(),
});

router.get(
  `${B}/papers/:id/annotations`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const query = parse(annotationQuery, req.query);
    const where: Prisma.ResearchAnnotationWhereInput = {
      userId,
      paperId: idParam(req),
      ...(query.page ? { page: query.page } : {}),
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.color ? { color: query.color } : {}),
      ...(query.q
        ? {
            OR: [
              { selectedText: { contains: query.q, mode: "insensitive" } },
              { comment: { contains: query.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      db.researchAnnotation.count({ where }),
      db.researchAnnotation.findMany({
        where,
        orderBy: [{ page: "asc" }, { createdAt: "asc" }],
        take: query.limit,
        skip: query.offset,
      }),
    ]);
    res.json({
      items: rows.map(annotationDto),
      meta: pageMeta(total, query.limit, query.offset),
    });
  }),
);

router.get(
  `${B}/annotations/search`,
  requireAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const query = parse(
      pageSchema.extend({ q: z.string().trim().min(1).max(200) }),
      req.query,
    );
    const where: Prisma.ResearchAnnotationWhereInput = {
      userId,
      OR: [
        { selectedText: { contains: query.q, mode: "insensitive" } },
        { comment: { contains: query.q, mode: "insensitive" } },
      ],
    };
    const [total, rows] = await Promise.all([
      db.researchAnnotation.count({ where }),
      db.researchAnnotation.findMany({
        where,
        include: { paper: { select: { id: true, title: true } } },
        orderBy: { updatedAt: "desc" },
        take: query.limit,
        skip: query.offset,
      }),
    ]);
    res.json({
      items: rows.map((r) => ({ ...annotationDto(r), paper: r.paper })),
      meta: pageMeta(total, query.limit, query.offset),
    });
  }),
);

const annotationPatchSchema = annotationSchema.partial().strict();

router.patch(
  `${B}/annotations/:id`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(annotationPatchSchema, req.body);
    const existing = await db.researchAnnotation.findUnique({
      where: { id: idParam(req) },
    });
    if (!existing || existing.userId !== userId) {
      throw new NotFoundError("ANNOTATION_NOT_FOUND", "Annotation not found.");
    }
    const row = await db.researchAnnotation.update({
      where: { id: existing.id },
      data: {
        ...(body.page !== undefined ? { page: body.page } : {}),
        ...(body.kind !== undefined ? { kind: body.kind } : {}),
        ...(body.color !== undefined ? { color: body.color } : {}),
        ...(body.selectedText !== undefined
          ? { selectedText: body.selectedText }
          : {}),
        ...(body.comment !== undefined ? { comment: body.comment } : {}),
        ...(body.rects !== undefined
          ? { rects: body.rects as Prisma.InputJsonValue }
          : {}),
        ...(body.textQuote !== undefined
          ? {
              textQuote:
                body.textQuote === null
                  ? Prisma.DbNull
                  : (body.textQuote as Prisma.InputJsonValue),
            }
          : {}),
      },
    });
    res.json({ item: annotationDto(row) });
  }),
);

router.delete(
  `${B}/annotations/:id`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const deleted = await db.researchAnnotation.deleteMany({
      where: { id: idParam(req), userId },
    });
    if (deleted.count === 0) {
      throw new NotFoundError("ANNOTATION_NOT_FOUND", "Annotation not found.");
    }
    res.status(204).send();
  }),
);

// ---------------------------------------------------------------------------
// Notebook (private, revision-conflict autosave)
// ---------------------------------------------------------------------------

function notebookMarkdown(content: unknown): string {
  if (content && typeof content === "object" && "markdown" in content) {
    const md = (content as { markdown?: unknown }).markdown;
    return typeof md === "string" ? md : "";
  }
  return "";
}

router.get(
  `${B}/papers/:id/notebook`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const paper = await loadPublicPaper(idParam(req));
    const row = await db.researchNotebook.findUnique({
      where: { userId_paperId: { userId, paperId: paper.id } },
    });
    res.json({
      item: row
        ? {
            id: row.id,
            paperId: row.paperId,
            content: row.content,
            markdown: notebookMarkdown(row.content),
            revision: row.revision,
            createdAt: iso(row.createdAt),
            updatedAt: iso(row.updatedAt),
          }
        : {
            id: null,
            paperId: paper.id,
            content: { markdown: "" },
            markdown: "",
            revision: 0,
            createdAt: null,
            updatedAt: null,
          },
    });
  }),
);

const notebookPutSchema = z
  .object({
    markdown: safeText(200_000),
    revision: z.number().int().min(0),
  })
  .strict();

router.put(
  `${B}/papers/:id/notebook`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const paper = await loadPublicPaper(idParam(req));
    const body = parse(notebookPutSchema, req.body);
    const content = { markdown: body.markdown };
    const row = await db.$transaction(async (tx) => {
      const existing = await tx.researchNotebook.findUnique({
        where: { userId_paperId: { userId, paperId: paper.id } },
      });
      if (!existing) {
        if (body.revision !== 0) {
          throw new ConflictError(
            "NOTEBOOK_REVISION_CONFLICT",
            "Notebook does not exist yet; save with revision 0.",
            { currentRevision: 0 },
          );
        }
        const created = await tx.researchNotebook.create({
          data: { userId, paperId: paper.id, content, revision: 1 },
        });
        await tx.researchNotebookRevision.create({
          data: { notebookId: created.id, revision: 1, content },
        });
        return created;
      }
      if (body.revision !== existing.revision) {
        throw new ConflictError(
          "NOTEBOOK_REVISION_CONFLICT",
          "Notebook changed since you loaded it; reload before saving.",
          { currentRevision: existing.revision },
        );
      }
      const updated = await tx.researchNotebook.update({
        where: { id: existing.id },
        data: { content, revision: existing.revision + 1 },
      });
      await tx.researchNotebookRevision.create({
        data: {
          notebookId: existing.id,
          revision: updated.revision,
          content,
        },
      });
      await recordResearchActivity(tx, {
        userId,
        type: "research_notebook_saved",
        paperId: paper.id,
        title: paper.title,
        idempotencyKey: `research_notebook_saved:${existing.id}:${updated.revision}`,
      });
      return updated;
    });
    res.json({
      item: {
        id: row.id,
        paperId: row.paperId,
        content: row.content,
        markdown: notebookMarkdown(row.content),
        revision: row.revision,
        updatedAt: iso(row.updatedAt),
      },
    });
  }),
);

router.get(
  `${B}/papers/:id/notebook/revisions`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const query = parse(pageSchema, req.query);
    const notebook = await db.researchNotebook.findUnique({
      where: { userId_paperId: { userId, paperId: idParam(req) } },
      select: { id: true },
    });
    if (!notebook) {
      res.json({ items: [], meta: pageMeta(0, query.limit, query.offset) });
      return;
    }
    const [total, rows] = await Promise.all([
      db.researchNotebookRevision.count({ where: { notebookId: notebook.id } }),
      db.researchNotebookRevision.findMany({
        where: { notebookId: notebook.id },
        orderBy: { revision: "desc" },
        take: query.limit,
        skip: query.offset,
      }),
    ]);
    res.json({
      items: rows.map((r) => ({
        revision: r.revision,
        markdown: notebookMarkdown(r.content),
        createdAt: iso(r.createdAt),
      })),
      meta: pageMeta(total, query.limit, query.offset),
    });
  }),
);

router.get(
  `${B}/papers/:id/notebook/export`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const paper = await loadPublicPaper(idParam(req));
    const row = await db.researchNotebook.findUnique({
      where: { userId_paperId: { userId, paperId: paper.id } },
    });
    const citation = formatCitation(rowToNormalized(paper), "apa");
    const markdown = [
      `# ${paper.title}`,
      "",
      `> ${citation.formatted}`,
      "",
      notebookMarkdown(row?.content),
      "",
    ].join("\n");
    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="notebook-${paper.id}.md"`,
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.send(markdown);
  }),
);

// ---------------------------------------------------------------------------
// Citations + bibliography export
// ---------------------------------------------------------------------------

router.get(
  `${B}/papers/:id/citation`,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({
        style: z.enum(CITATION_STYLES).default("apa"),
        locator: z.string().max(100).optional(),
      }),
      req.query,
    );
    const paper = await loadPublicPaper(idParam(req));
    res.json({
      item: formatCitation(rowToNormalized(paper), query.style, query.locator),
    });
  }),
);

const citationCreateSchema = z
  .object({
    paperId: z.string().min(1).max(100),
    style: z.enum(CITATION_STYLES).default("apa"),
    locator: z.string().max(100).nullable().optional(),
  })
  .strict();

router.post(
  `${B}/citations`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(citationCreateSchema, req.body);
    const paper = await loadPublicPaper(body.paperId);
    const formatted = formatCitation(
      rowToNormalized(paper), body.style, body.locator,
    );
    const existing = await db.researchCitation.findFirst({
      where: {
        userId, paperId: paper.id, style: body.style,
        locator: body.locator ?? null,
      },
    });
    const row =
      existing ??
      (await db.researchCitation.create({
        data: {
          userId,
          paperId: paper.id,
          style: body.style,
          formatted: formatted.formatted,
          citationKey: formatted.citationKey,
          locator: body.locator ?? null,
        },
      }));
    res.status(existing ? 200 : 201).json({
      item: {
        id: row.id, paperId: row.paperId, style: row.style,
        formatted: row.formatted, citationKey: row.citationKey,
        locator: row.locator, missingFields: formatted.missingFields,
        createdAt: iso(row.createdAt),
      },
    });
  }),
);

router.get(
  `${B}/citations`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const query = parse(pageSchema, req.query);
    const [total, rows] = await Promise.all([
      db.researchCitation.count({ where: { userId } }),
      db.researchCitation.findMany({
        where: { userId },
        include: { paper: { select: { id: true, title: true } } },
        orderBy: { createdAt: "desc" },
        take: query.limit,
        skip: query.offset,
      }),
    ]);
    res.json({
      items: rows.map((r) => ({
        id: r.id, paperId: r.paperId, style: r.style,
        formatted: r.formatted, citationKey: r.citationKey,
        locator: r.locator, paper: r.paper, createdAt: iso(r.createdAt),
      })),
      meta: pageMeta(total, query.limit, query.offset),
    });
  }),
);

const bibliographySchema = z
  .object({
    paperIds: z.array(z.string().min(1).max(100)).max(200).optional(),
    collectionId: z.string().max(100).optional(),
    format: z
      .enum(["bibtex", "ris", "csl-json", "text", "markdown", "csv"])
      .default("bibtex"),
    style: z.enum(CITATION_STYLES).default("apa"),
  })
  .strict()
  .refine(
    (v) => Boolean(v.paperIds?.length) !== Boolean(v.collectionId),
    "Provide paperIds or collectionId, not both.",
  );

router.post(
  `${B}/bibliography`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = parse(bibliographySchema, req.body);
    let paperIds = body.paperIds ?? [];
    if (body.collectionId) {
      const collection = await loadCollection(body.collectionId);
      await assertCollectionReadable(collection, userId);
      paperIds = collection.items.map((i) => i.paperId);
    }
    const rows = await db.researchPaper.findMany({
      where: { id: { in: paperIds }, status: "published" },
      include: paperInclude,
    });
    const byId = new Map((rows as PaperRow[]).map((r) => [r.id, r]));
    const papers = paperIds
      .map((id) => byId.get(id))
      .filter((r): r is PaperRow => Boolean(r))
      .map(rowToNormalized);
    const taken = new Set<string>();
    let content: string;
    let contentType = "text/plain; charset=utf-8";
    switch (body.format) {
      case "bibtex":
        content = papers.map((p) => paperToBibtex(p, taken)).join("\n\n");
        break;
      case "ris":
        content = papers.map(paperToRis).join("\n\n");
        break;
      case "csl-json":
        content = JSON.stringify(
          papers.map((p) => paperToCslJson(p, taken)), null, 2,
        );
        contentType = "application/json; charset=utf-8";
        break;
      case "csv": {
        content = toCsv(
          ["citationKey", "title", "authors", "year", "venue", "doi", "arxiv", "url"],
          papers.map((p) => [
            citationKeyFor(p, taken),
            p.title,
            p.authors.map((a) => a.name).join("; "),
            p.year ?? "",
            p.venue ?? "",
            p.identifiers.find((i) => i.kind === "DOI")?.value ?? "",
            p.identifiers.find((i) => i.kind === "ARXIV")?.value ?? "",
            p.sourceUrl ?? "",
          ]),
        );
        contentType = "text/csv; charset=utf-8";
        break;
      }
      case "markdown":
        content = papers
          .map((p, i) => `${i + 1}. ${formatCitation(p, body.style).formatted}`)
          .join("\n");
        contentType = "text/markdown; charset=utf-8";
        break;
      default:
        content = papers
          .map((p) => formatCitation(p, body.style).formatted)
          .join("\n\n");
    }
    res.json({
      format: body.format,
      style: body.style,
      count: papers.length,
      contentType,
      content,
    });
  }),
);

// ---------------------------------------------------------------------------
// Related + topics
// ---------------------------------------------------------------------------

router.get(
  `${B}/papers/:id/related`,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({ limit: z.coerce.number().int().min(1).max(25).default(10) }),
      req.query,
    );
    res.json({ items: await relatedPapers(idParam(req), query.limit) });
  }),
);

router.get(
  `${B}/topics`,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      pageSchema.extend({ q: z.string().max(120).optional() }),
      req.query,
    );
    const where: Prisma.ResearchTopicWhereInput = query.q
      ? { name: { contains: query.q, mode: "insensitive" } }
      : {};
    const [total, rows, follows] = await Promise.all([
      db.researchTopic.count({ where }),
      db.researchTopic.findMany({
        where,
        include: { _count: { select: { papers: true, followers: true } } },
        orderBy: { name: "asc" },
        take: query.limit,
        skip: query.offset,
      }),
      req.user
        ? db.researchTopicFollow.findMany({
            where: { userId: req.user.id },
            select: { topicId: true },
          })
        : Promise.resolve([]),
    ]);
    const followed = new Set(follows.map((f) => f.topicId));
    res.json({
      items: rows.map((t) => ({
        id: t.id, slug: t.slug, name: t.name, description: t.description,
        paperCount: t._count.papers, followerCount: t._count.followers,
        following: followed.has(t.id),
      })),
      meta: pageMeta(total, query.limit, query.offset),
    });
  }),
);

router.post(
  `${B}/topics/:slug/follow`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const topic = await db.researchTopic.findUnique({
      where: { slug: idParam(req, "slug") },
    });
    if (!topic) throw new NotFoundError("TOPIC_NOT_FOUND", "Topic not found.");
    await db.researchTopicFollow.upsert({
      where: { userId_topicId: { userId, topicId: topic.id } },
      update: {},
      create: { userId, topicId: topic.id },
    });
    res.json({ item: { slug: topic.slug, following: true } });
  }),
);

router.delete(
  `${B}/topics/:slug/follow`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const topic = await db.researchTopic.findUnique({
      where: { slug: idParam(req, "slug") },
      select: { id: true },
    });
    if (!topic) throw new NotFoundError("TOPIC_NOT_FOUND", "Topic not found.");
    await db.researchTopicFollow.deleteMany({
      where: { userId, topicId: topic.id },
    });
    res.json({ item: { slug: idParam(req, "slug"), following: false } });
  }),
);

// ---------------------------------------------------------------------------
// Discussions (B12 reuse, public metadata only) + save-as-resource (B01)
// ---------------------------------------------------------------------------

const discussionCreateSchema = z
  .object({
    title: safeText(200).trim().min(3).optional(),
    body: safeText(20_000).trim().min(1),
    categorySlug: z.string().max(80).default("ai-engineering"),
  })
  .strict();

router.post(
  `${B}/papers/:id/discussion`,
  requireAuth,
  writeLimit,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    await assertCanParticipate(userId);
    const body = parse(discussionCreateSchema, req.body);
    const paper = await loadPublicPaper(idParam(req));
    const title = body.title ?? `Discussion: ${paper.title}`.slice(0, 200);
    const thread = await db.$transaction(async (tx) => {
      const category =
        (await tx.discussionCategory.findUnique({
          where: { slug: body.categorySlug },
        })) ??
        (await tx.discussionCategory.findFirst({
          where: { status: "active" },
          orderBy: { position: "asc" },
        }));
      if (!category) {
        throw new ValidationError(
          "UNKNOWN_CATEGORY",
          "No active community category exists yet.",
        );
      }
      const base = slugifyTitle(title);
      let slug = base;
      for (let i = 0; i < 5; i++) {
        const clash = await tx.discussionThread.findUnique({
          where: { slug },
          select: { id: true },
        });
        if (!clash) break;
        slug = `${base.slice(0, 72)}-${createHash("sha256")
          .update(`${paper.id}:${Date.now()}:${i}`)
          .digest("hex")
          .slice(0, 6)}`;
      }
      const now = new Date();
      const created = await tx.discussionThread.create({
        data: {
          slug,
          type: "discussion",
          status: "published",
          title,
          body: body.body,
          summary: body.body.replace(/\s+/g, " ").slice(0, 220),
          categoryId: category.id,
          authorId: userId,
          researchPaperId: paper.id,
          searchText: `discussion research ${paper.title}`.slice(0, 1000),
          publishedAt: now,
          lastActivityAt: now,
        },
      });
      await tx.discussionRevision.create({
        data: {
          threadId: created.id,
          versionNumber: 1,
          title,
          body: body.body,
          editedById: userId,
          editReason: "Created from research paper",
        },
      });
      await tx.discussionSubscription.create({
        data: { threadId: created.id, userId, level: "all" },
      });
      return created;
    });
    res.status(201).json({
      item: {
        id: thread.id,
        slug: thread.slug,
        title: thread.title,
        researchPaperId: paper.id,
        href: `/community/${thread.slug}`,
      },
    });
  }),
);

router.get(
  `${B}/papers/:id/discussions`,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const query = parse(pageSchema, req.query);
    const paper = await loadPublicPaper(idParam(req));
    const where: Prisma.DiscussionThreadWhereInput = {
      researchPaperId: paper.id,
      status: { in: ["published", "archived"] },
      restricted: false,
      cohortId: null,
    };
    const [total, rows] = await Promise.all([
      db.discussionThread.count({ where }),
      db.discussionThread.findMany({
        where,
        include: { author: { select: { id: true, name: true } } },
        orderBy: { lastActivityAt: "desc" },
        take: query.limit,
        skip: query.offset,
      }),
    ]);
    res.json({
      items: rows.map((t) => ({
        id: t.id, slug: t.slug, title: t.title, summary: t.summary,
        author: t.author, answerCount: t.answerCount,
        commentCount: t.commentCount, score: t.score,
        href: `/community/${t.slug}`,
        lastActivityAt: iso(t.lastActivityAt),
        createdAt: iso(t.createdAt),
      })),
      meta: pageMeta(total, query.limit, query.offset),
    });
  }),
);

router.post(
  `${B}/papers/:id/save-resource`,
  requireAuth,
  writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const paper = await loadPublicPaper(idParam(req));
    const url =
      paper.sourceUrl ??
      paper.accessLocations[0]?.url ??
      `https://doi.org/${paper.identifiers.find((i) => i.kind === "DOI")?.value ?? ""}`;
    if (!/^https?:\/\//.test(url)) {
      throw new ValidationError(
        "NO_RESOURCE_URL",
        "This paper has no public URL to save as a resource.",
      );
    }
    const result = await db.$transaction(async (tx) => {
      const resource = await tx.resource.upsert({
        where: { url },
        update: {},
        create: {
          source: paper.venue ?? paper.sourceProvider,
          title: paper.title,
          type: "Research Paper",
          description:
            paper.abstract.slice(0, 500) ||
            `Research paper${paper.year ? ` (${paper.year})` : ""}.`,
          level: "Advanced",
          access: paper.oaStatus === "OPEN_ACCESS" ? "Free" : "External",
          tags: paper.topics.map((t) => t.topic.name).slice(0, 10),
          url,
          status: "curated",
          attribution: `Metadata via ${paper.sourceProvider}`,
          license: paper.license ?? "",
          ownerId: userId,
        },
      });
      await tx.savedResource.upsert({
        where: { userId_resourceId: { userId, resourceId: resource.id } },
        update: {},
        create: { userId, resourceId: resource.id, status: "saved" },
      });
      return resource;
    });
    res.status(201).json({
      item: {
        resourceId: result.id,
        title: result.title,
        url: result.url,
        saved: true,
      },
    });
  }),
);

// ---------------------------------------------------------------------------
// Reports (B10 ContentReport reuse) + analytics + admin correction
// ---------------------------------------------------------------------------

const reportSchema = z
  .object({
    reason: z.enum([
      "spam", "harassment", "threat", "fraud", "impersonation", "privacy",
      "copyright", "inappropriate", "malicious", "educational", "security",
      "other",
    ]),
    description: safeText(4000).trim().default(""),
  })
  .strict();

router.post(
  `${B}/papers/:id/report`,
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    await assertCanParticipate(userId);
    const body = parse(reportSchema, req.body);
    const paper = await loadPublicPaper(idParam(req));
    const day = new Date().toISOString().slice(0, 10);
    const dedupeKey = createHash("sha256")
      .update(`${userId}:research_paper:${paper.id}:${body.reason}:${day}`)
      .digest("hex");
    try {
      const report = await db.contentReport.create({
        data: {
          publicId: publicId("RPT"),
          reporterId: userId,
          targetType: "research_paper",
          targetResearchPaperId: paper.id,
          category: body.reason,
          details: body.description,
          priority: CATEGORY_PRIORITY[body.reason] ?? "normal",
          dedupeKey,
        },
      });
      res.status(201).json({
        reportId: report.id, publicId: report.publicId, duplicate: false,
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        const existing = await db.contentReport.findUnique({
          where: { dedupeKey },
        });
        res.json({
          reportId: existing?.id ?? null,
          publicId: existing?.publicId ?? null,
          duplicate: true,
        });
        return;
      }
      throw err;
    }
  }),
);

router.get(
  `${B}/me/analytics`,
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const [
      byStatus, favorites, annotations, notebooks, documents, citations,
      collections, topicsFollowed, activity, recentCompleted,
    ] = await Promise.all([
      db.userPaper.groupBy({
        by: ["status"], where: { userId }, _count: { _all: true },
      }),
      db.userPaper.count({ where: { userId, favorite: true } }),
      db.researchAnnotation.count({ where: { userId } }),
      db.researchNotebook.count({ where: { userId } }),
      db.researchDocument.count({ where: { ownerId: userId } }),
      db.researchCitation.count({ where: { userId } }),
      db.researchCollection.count({ where: { ownerId: userId } }),
      db.researchTopicFollow.count({ where: { userId } }),
      db.learningActivity.groupBy({
        by: ["type"],
        where: { userId, entityType: "research_paper" },
        _count: { _all: true },
      }),
      db.userPaper.findMany({
        where: { userId, status: "COMPLETED" },
        include: { paper: { select: { id: true, title: true } } },
        orderBy: { completedAt: "desc" },
        take: 5,
      }),
    ]);
    const statusCounts: Record<string, number> = {
      TO_READ: 0, READING: 0, COMPLETED: 0, ARCHIVED: 0,
    };
    for (const row of byStatus) statusCounts[row.status] = row._count._all;
    res.json({
      item: {
        library: statusCounts,
        libraryTotal: Object.values(statusCounts).reduce((a, b) => a + b, 0),
        favorites,
        annotations,
        notebooks,
        documents,
        citations,
        collections,
        topicsFollowed,
        activity: Object.fromEntries(
          activity.map((a) => [a.type, a._count._all]),
        ),
        recentCompleted: recentCompleted.map((r) => ({
          paper: r.paper,
          completedAt: iso(r.completedAt),
        })),
        definitions: {
          libraryTotal: "Papers in your private library, by reading status.",
          activity: "B01 LearningActivity rows for research actions.",
        },
      },
    });
  }),
);

const adminPatchSchema = z
  .object({
    title: safeText(1000).trim().min(3).optional(),
    abstract: safeText(50_000).optional(),
    year: z.number().int().min(1000).max(2100).nullable().optional(),
    venue: safeText(500).nullable().optional(),
    publisher: safeText(500).nullable().optional(),
    volume: z.string().max(60).nullable().optional(),
    issue: z.string().max(60).nullable().optional(),
    pages: z.string().max(60).nullable().optional(),
    type: z.enum(PAPER_TYPES).optional(),
    oaStatus: z.enum(OA_STATUSES).optional(),
    license: z.string().max(300).nullable().optional(),
    status: z.enum(["published", "restricted"]).optional(),
    reason: safeText(2000).trim().min(3),
  })
  .strict();

async function adminPatchPaper(req: Request) {
  const body = parse(adminPatchSchema, req.body);
  const actor = actorOf(req);
  const existing = await loadPaper(db, idParam(req));
  const { reason, ...data } = body;
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.researchPaper.update({
      where: { id: existing.id },
      data,
      include: paperInclude,
    });
    await audit(tx, {
      actorId: actor.userId,
      actorRole: actor.roles[0] ?? null,
      action:
        data.status === "restricted"
          ? "research.paper.restrict"
          : "research.paper.correct",
      targetType: "research_paper",
      targetId: existing.id,
      reason,
      before: {
        title: existing.title, status: existing.status,
        oaStatus: existing.oaStatus, year: existing.year,
      },
      after: data as Record<string, unknown>,
      requestId: req.requestId,
      ip: req.ip,
    });
    return row;
  });
  return { item: paperDto(updated as PaperRow) };
}

router.patch(
  "/api/v1/admin/research/papers/:id",
  requireAuth,
  withAdminActor,
  requirePermission("admin.content.remove"),
  writeLimit,
  asyncHandler(async (req, res) => {
    res.json(await adminPatchPaper(req));
  }),
);
// Legacy papers-stub PATCH: admin metadata correction (same handler).
router.patch(
  "/api/v1/papers/:id",
  requireAuth,
  withAdminActor,
  requirePermission("admin.content.remove"),
  writeLimit,
  asyncHandler(async (req, res) => {
    res.json(await adminPatchPaper(req));
  }),
);
