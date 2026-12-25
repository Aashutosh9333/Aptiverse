// B13 research service: canonical-paper persistence + dedupe, DTOs,
// collection scope authorization (B14 institution context reuse),
// activity recording (B01 LearningActivity reuse) and related-paper
// computation. Private workspace rows are always owner-scoped in the
// query itself; public DTOs carry canonical metadata only.
import type { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import { ForbiddenError, NotFoundError } from "../../shared/errors.js";
import { recordActivity } from "../activity/service.js";
import {
  can,
  loadInstitutionContext,
  type InstitutionContext,
} from "../institutions/service.js";
import {
  cleanIdentifiers,
  findDedupeMatch,
  normalizeAuthorName,
  slugifyTopic,
  type DedupeCandidate,
  type DedupeMatch,
  type NormalizedPaper,
} from "./core.js";

export type Tx = Prisma.TransactionClient;
export type DbLike = typeof db | Tx;

export const paperInclude = {
  authors: {
    orderBy: { position: "asc" },
    include: { author: true },
  },
  identifiers: { orderBy: { kind: "asc" } },
  accessLocations: { orderBy: { kind: "asc" } },
  topics: { include: { topic: true } },
} satisfies Prisma.ResearchPaperInclude;

export type PaperRow = Prisma.ResearchPaperGetPayload<{
  include: typeof paperInclude;
}>;

const iso = (d: Date | null | undefined): string | null =>
  d ? d.toISOString() : null;

/** Public canonical metadata DTO. Never carries private workspace data. */
export function paperDto(paper: PaperRow) {
  return {
    id: paper.id,
    title: paper.title,
    abstract: paper.abstract,
    year: paper.year,
    publishedDate: iso(paper.publishedDate),
    venue: paper.venue,
    publisher: paper.publisher,
    volume: paper.volume,
    issue: paper.issue,
    pages: paper.pages,
    type: paper.type,
    language: paper.language,
    keywords: paper.keywords,
    citationCount: paper.citationCount,
    citationSource: paper.citationSource,
    citationRetrievedAt: iso(paper.citationRetrievedAt),
    oaStatus: paper.oaStatus,
    license: paper.license,
    sourceProvider: paper.sourceProvider,
    sourceUrl: paper.sourceUrl,
    status: paper.status,
    isDemo: paper.isDemo,
    authors: paper.authors.map((a) => ({
      id: a.author.id,
      name: a.author.name,
      orcid: a.author.orcid,
      position: a.position,
    })),
    identifiers: paper.identifiers.map((i) => ({
      kind: i.kind,
      value: i.value,
    })),
    accessLocations: paper.accessLocations.map((l) => ({
      id: l.id,
      url: l.url,
      kind: l.kind,
      license: l.license,
      isOpenAccess: l.isOpenAccess,
      source: l.source,
    })),
    topics: paper.topics.map((t) => ({
      id: t.topic.id,
      slug: t.topic.slug,
      name: t.topic.name,
    })),
    createdAt: iso(paper.createdAt),
    updatedAt: iso(paper.updatedAt),
  };
}

/** NormalizedPaper view of a stored row (citations/exports). */
export function rowToNormalized(paper: PaperRow): NormalizedPaper {
  return {
    title: paper.title,
    abstract: paper.abstract,
    year: paper.year,
    publishedDate: paper.publishedDate
      ? paper.publishedDate.toISOString().slice(0, 10)
      : null,
    venue: paper.venue,
    publisher: paper.publisher,
    volume: paper.volume,
    issue: paper.issue,
    pages: paper.pages,
    type: paper.type as NormalizedPaper["type"],
    language: paper.language,
    keywords: paper.keywords,
    citationCount: paper.citationCount,
    citationSource: paper.citationSource,
    oaStatus: paper.oaStatus as NormalizedPaper["oaStatus"],
    license: paper.license,
    sourceProvider: paper.sourceProvider,
    sourceUrl: paper.sourceUrl,
    authors: paper.authors.map((a) => ({
      name: a.author.name,
      orcid: a.author.orcid,
    })),
    identifiers: paper.identifiers.map((i) => ({
      kind: i.kind as NormalizedPaper["identifiers"][number]["kind"],
      value: i.value,
    })),
    locations: paper.accessLocations.map((l) => ({
      url: l.url,
      kind: l.kind as "LANDING" | "PDF",
      license: l.license,
      isOpenAccess: l.isOpenAccess,
      source: l.source,
    })),
    topics: paper.topics.map((t) => t.topic.name),
  };
}

export function buildSearchText(paper: NormalizedPaper): string {
  return [
    paper.authors.map((a) => a.name).join(" "),
    paper.keywords.join(" "),
    paper.venue ?? "",
    paper.topics.join(" "),
    paper.identifiers.map((i) => i.value).join(" "),
  ]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);
}

async function loadPaper(tx: DbLike, id: string): Promise<PaperRow> {
  const paper = await tx.researchPaper.findUnique({
    where: { id },
    include: paperInclude,
  });
  if (!paper) throw new NotFoundError("PAPER_NOT_FOUND", "Paper not found.");
  return paper as PaperRow;
}

export { loadPaper };

/** Publicly readable paper or 404 (restricted papers are hidden). */
export async function loadPublicPaper(id: string): Promise<PaperRow> {
  const paper = await loadPaper(db, id);
  if (paper.status !== "published") {
    throw new NotFoundError("PAPER_NOT_FOUND", "Paper not found.");
  }
  return paper;
}

/**
 * Dedupe candidates: exact-identifier rows plus a bounded title/year
 * neighbourhood for fuzzy matching. Never a full-table scan.
 */
export async function dedupeCandidates(
  tx: DbLike,
  candidate: NormalizedPaper,
): Promise<DedupeCandidate[]> {
  const ids = cleanIdentifiers(candidate.identifiers);
  const byId = new Map<string, DedupeCandidate>();
  const collect = (rows: PaperRow[]) => {
    for (const row of rows) {
      if (byId.has(row.id)) continue;
      byId.set(row.id, {
        id: row.id,
        title: row.title,
        year: row.year,
        firstAuthor: row.authors[0]?.author.name ?? null,
        identifiers: row.identifiers.map((i) => ({
          kind: i.kind as DedupeCandidate["identifiers"][number]["kind"],
          value: i.value,
        })),
      });
    }
  };
  if (ids.length) {
    const rows = await tx.researchPaper.findMany({
      where: {
        identifiers: {
          some: { OR: ids.map((i) => ({ kind: i.kind, value: i.value })) },
        },
      },
      include: paperInclude,
      take: 10,
    });
    collect(rows as PaperRow[]);
  }
  const titleWords = candidate.title
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 3);
  if (titleWords.length) {
    const rows = await tx.researchPaper.findMany({
      where: {
        AND: titleWords.map((w) => ({
          title: { contains: w, mode: "insensitive" as const },
        })),
        ...(candidate.year
          ? { year: { gte: candidate.year - 1, lte: candidate.year + 1 } }
          : {}),
      },
      include: paperInclude,
      take: 25,
    });
    collect(rows as PaperRow[]);
  }
  return [...byId.values()];
}

export async function findMatch(
  tx: DbLike,
  candidate: NormalizedPaper,
): Promise<DedupeMatch | null> {
  return findDedupeMatch(candidate, await dedupeCandidates(tx, candidate));
}

async function upsertAuthor(
  tx: Tx,
  author: { name: string; orcid: string | null },
): Promise<string> {
  if (author.orcid) {
    const row = await tx.researchAuthor.upsert({
      where: { orcid: author.orcid },
      update: {},
      create: {
        name: author.name,
        normalizedName: normalizeAuthorName(author.name),
        orcid: author.orcid,
      },
    });
    return row.id;
  }
  const normalizedName = normalizeAuthorName(author.name);
  const existing = await tx.researchAuthor.findFirst({
    where: { normalizedName, orcid: null },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (existing) return existing.id;
  const row = await tx.researchAuthor.create({
    data: { name: author.name, normalizedName },
  });
  return row.id;
}

async function attachTopics(tx: Tx, paperId: string, topics: string[]) {
  for (const name of [...new Set(topics.map((t) => t.trim()).filter(Boolean))].slice(0, 12)) {
    const slug = slugifyTopic(name);
    const topic = await tx.researchTopic.upsert({
      where: { slug },
      update: {},
      create: { slug, name: name.slice(0, 120) },
    });
    await tx.researchPaperTopic.upsert({
      where: { paperId_topicId: { paperId, topicId: topic.id } },
      update: {},
      create: { paperId, topicId: topic.id },
    });
  }
}

export interface PersistResult {
  paper: PaperRow;
  created: boolean;
  match: DedupeMatch | null;
}

/**
 * Persist a normalized paper, reusing the canonical row on an exact
 * identifier match (or an explicitly chosen reusePaperId after a
 * fuzzy preview). Fuzzy matches are never auto-merged. Reuse fills
 * missing metadata only — existing curated values win.
 */
export async function persistPaper(
  tx: Tx,
  candidate: NormalizedPaper,
  options: { reusePaperId?: string; isDemo?: boolean } = {},
): Promise<PersistResult> {
  const match = await findMatch(tx, candidate);
  const reuseId =
    options.reusePaperId ??
    (match?.kind === "exact-identifier" ? match.paperId : undefined);
  if (reuseId) {
    const existing = await loadPaper(tx, reuseId);
    const fill: Prisma.ResearchPaperUpdateInput = {};
    if (!existing.abstract && candidate.abstract) fill.abstract = candidate.abstract;
    if (!existing.year && candidate.year) fill.year = candidate.year;
    if (!existing.venue && candidate.venue) fill.venue = candidate.venue;
    if (!existing.publisher && candidate.publisher) fill.publisher = candidate.publisher;
    if (!existing.volume && candidate.volume) fill.volume = candidate.volume;
    if (!existing.issue && candidate.issue) fill.issue = candidate.issue;
    if (!existing.pages && candidate.pages) fill.pages = candidate.pages;
    if (!existing.license && candidate.license) fill.license = candidate.license;
    if (!existing.sourceUrl && candidate.sourceUrl) fill.sourceUrl = candidate.sourceUrl;
    if (existing.keywords.length === 0 && candidate.keywords.length) {
      fill.keywords = candidate.keywords;
    }
    if (candidate.citationCount !== null) {
      fill.citationCount = candidate.citationCount;
      fill.citationSource = candidate.citationSource;
      fill.citationRetrievedAt = new Date();
    }
    if (Object.keys(fill).length) {
      await tx.researchPaper.update({ where: { id: existing.id }, data: fill });
    }
    for (const id of cleanIdentifiers(candidate.identifiers)) {
      await tx.researchIdentifier.upsert({
        where: { kind_value: { kind: id.kind, value: id.value } },
        update: {},
        create: { paperId: existing.id, kind: id.kind, value: id.value },
      });
    }
    for (const loc of candidate.locations) {
      await tx.researchAccessLocation.upsert({
        where: { paperId_url: { paperId: existing.id, url: loc.url } },
        update: {},
        create: { paperId: existing.id, ...loc },
      });
    }
    if (existing.authors.length === 0 && candidate.authors.length) {
      for (const [position, author] of candidate.authors.entries()) {
        const authorId = await upsertAuthor(tx, author);
        await tx.researchPaperAuthor.create({
          data: { paperId: existing.id, authorId, position },
        });
      }
    }
    await attachTopics(tx, existing.id, candidate.topics);
    return { paper: await loadPaper(tx, existing.id), created: false, match };
  }

  const created = await tx.researchPaper.create({
    data: {
      title: candidate.title,
      abstract: candidate.abstract,
      year: candidate.year,
      publishedDate: candidate.publishedDate
        ? new Date(`${candidate.publishedDate}T00:00:00.000Z`)
        : null,
      venue: candidate.venue,
      publisher: candidate.publisher,
      volume: candidate.volume,
      issue: candidate.issue,
      pages: candidate.pages,
      type: candidate.type,
      language: candidate.language,
      keywords: candidate.keywords,
      citationCount: candidate.citationCount,
      citationSource: candidate.citationSource,
      citationRetrievedAt: candidate.citationCount !== null ? new Date() : null,
      oaStatus: candidate.oaStatus,
      license: candidate.license,
      sourceProvider: candidate.sourceProvider,
      sourceUrl: candidate.sourceUrl,
      isDemo: options.isDemo ?? false,
      searchText: buildSearchText(candidate),
    },
  });
  for (const [position, author] of candidate.authors.entries()) {
    const authorId = await upsertAuthor(tx, author);
    await tx.researchPaperAuthor.upsert({
      where: { paperId_authorId: { paperId: created.id, authorId } },
      update: {},
      create: { paperId: created.id, authorId, position },
    });
  }
  for (const id of cleanIdentifiers(candidate.identifiers)) {
    await tx.researchIdentifier.create({
      data: { paperId: created.id, kind: id.kind, value: id.value },
    });
  }
  for (const loc of candidate.locations) {
    await tx.researchAccessLocation.upsert({
      where: { paperId_url: { paperId: created.id, url: loc.url } },
      update: {},
      create: { paperId: created.id, ...loc },
    });
  }
  await attachTopics(tx, created.id, candidate.topics);
  return { paper: await loadPaper(tx, created.id), created: true, match };
}

// ---------------------------------------------------------------------------
// Collection scope authorization (B14 wiring)
// ---------------------------------------------------------------------------

export interface CollectionScopeRef {
  scope: string;
  organizationId: string | null;
  departmentId: string | null;
  cohortId: string | null;
  ownerId: string;
  visibility: string;
}

/**
 * Can this user read a collection's metadata? Owner always; PUBLIC
 * anyone; PRIVATE scoped = scope members (institution context check,
 * non-members indistinguishable from missing). Returns the institution
 * context when one was loaded (for manage checks).
 */
export async function assertCollectionReadable(
  collection: CollectionScopeRef & { id: string },
  userId: string | null,
): Promise<InstitutionContext | null> {
  if (userId && collection.ownerId === userId) return null;
  if (collection.visibility === "PUBLIC") return null;
  if (!userId || !collection.organizationId) {
    throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
  }
  const ctx = await loadInstitutionContext(collection.organizationId, userId);
  if (await scopeReadable(ctx, collection)) return ctx;
  throw new NotFoundError("COLLECTION_NOT_FOUND", "Collection not found.");
}

async function scopeReadable(
  ctx: InstitutionContext,
  collection: CollectionScopeRef,
): Promise<boolean> {
  if (collection.scope === "INSTITUTION") {
    return can(ctx, "institution.research.read") || can(ctx, "institution.read");
  }
  if (collection.scope === "DEPARTMENT" && collection.departmentId) {
    return (
      can(ctx, "institution.research.read", {
        departmentId: collection.departmentId,
      }) ||
      can(ctx, "institution.read", { departmentId: collection.departmentId })
    );
  }
  if (collection.scope === "COHORT" && collection.cohortId) {
    if (ctx.cohortRoles.has(collection.cohortId)) return true;
    const cohort = await db.cohort.findUnique({
      where: { id: collection.cohortId },
      select: { departmentId: true, programId: true },
    });
    return can(ctx, "institution.research.read", {
      cohortId: collection.cohortId,
      cohortDepartmentId: cohort?.departmentId,
      cohortProgramId: cohort?.programId,
    });
  }
  return false;
}

/**
 * Creating/managing a scoped collection requires
 * institution.research.manage in that scope (RESEARCH_COORDINATOR +
 * institution owner/admin). Personal collections are owner-only.
 */
export async function assertCanManageScope(
  userId: string,
  scope: {
    scope: string;
    organizationId?: string | null;
    departmentId?: string | null;
    cohortId?: string | null;
  },
): Promise<InstitutionContext | null> {
  if (scope.scope === "PERSONAL") return null;
  if (!scope.organizationId) {
    throw new ForbiddenError(
      "PERMISSION_DENIED",
      "Scoped collections need an organization.",
    );
  }
  const ctx = await loadInstitutionContext(scope.organizationId, userId);
  let scopeRef: Parameters<typeof can>[2] = {};
  if (scope.scope === "DEPARTMENT") {
    scopeRef = { departmentId: scope.departmentId };
  } else if (scope.scope === "COHORT" && scope.cohortId) {
    const cohort = await db.cohort.findUnique({
      where: { id: scope.cohortId },
      select: { organizationId: true, departmentId: true, programId: true },
    });
    if (!cohort || cohort.organizationId !== scope.organizationId) {
      throw new NotFoundError("COHORT_NOT_FOUND", "Cohort not found.");
    }
    scopeRef = {
      cohortId: scope.cohortId,
      cohortDepartmentId: cohort.departmentId,
      cohortProgramId: cohort.programId,
    };
  }
  if (!can(ctx, "institution.research.manage", scopeRef)) {
    throw new ForbiddenError(
      "PERMISSION_DENIED",
      "Your institution role cannot manage research collections in this scope.",
    );
  }
  return ctx;
}

// ---------------------------------------------------------------------------
// Activity (B01 LearningActivity reuse — no ResearchActivity table)
// ---------------------------------------------------------------------------

export async function recordResearchActivity(
  tx: Tx,
  input: {
    userId: string;
    type:
      | "research_paper_saved"
      | "research_paper_completed"
      | "research_annotation_created"
      | "research_notebook_saved";
    paperId: string;
    title: string;
    idempotencyKey: string;
  },
): Promise<void> {
  await recordActivity(tx, {
    userId: input.userId,
    type: input.type,
    entityType: "research_paper",
    entityId: input.paperId,
    title: input.title.slice(0, 200),
    idempotencyKey: input.idempotencyKey,
  });
}

// ---------------------------------------------------------------------------
// Related papers: stored edges first, then deterministic shared
// topic/author overlap. Published metadata only.
// ---------------------------------------------------------------------------

export async function relatedPapers(paperId: string, limit: number) {
  const paper = await loadPublicPaper(paperId);
  const edges = await db.researchRelation.findMany({
    where: { OR: [{ fromPaperId: paperId }, { toPaperId: paperId }] },
    take: 50,
  });
  const edgeIds = new Map<string, string>();
  for (const e of edges) {
    const other = e.fromPaperId === paperId ? e.toPaperId : e.fromPaperId;
    edgeIds.set(other, e.kind);
  }
  const topicIds = paper.topics.map((t) => t.topicId);
  const authorIds = paper.authors.map((a) => a.authorId);
  const candidates = await db.researchPaper.findMany({
    where: {
      status: "published",
      id: { not: paperId },
      OR: [
        ...(edgeIds.size ? [{ id: { in: [...edgeIds.keys()] } }] : []),
        ...(topicIds.length
          ? [{ topics: { some: { topicId: { in: topicIds } } } }]
          : []),
        ...(authorIds.length
          ? [{ authors: { some: { authorId: { in: authorIds } } } }]
          : []),
      ],
    },
    include: paperInclude,
    take: 100,
  });
  const scored = (candidates as PaperRow[])
    .map((row) => {
      const sharedTopics = row.topics.filter((t) =>
        topicIds.includes(t.topicId),
      ).length;
      const sharedAuthors = row.authors.filter((a) =>
        authorIds.includes(a.authorId),
      ).length;
      const edge = edgeIds.get(row.id) ?? null;
      const score =
        (edge ? 100 : 0) + sharedTopics * 10 + sharedAuthors * 25;
      return { row, score, edge, sharedTopics, sharedAuthors };
    })
    .filter((s) => s.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.row.citationCount ?? 0) - (a.row.citationCount ?? 0) ||
        a.row.title.localeCompare(b.row.title),
    )
    .slice(0, limit);
  return scored.map((s) => ({
    paper: paperDto(s.row),
    relation: s.edge,
    sharedTopics: s.sharedTopics,
    sharedAuthors: s.sharedAuthors,
    score: s.score,
  }));
}
