// B13 research providers: Crossref (DOI), OpenAlex (discovery),
// arXiv (preprints), Semantic Scholar (optional enrichment).
//
// Verified provider terms (web check, Dec 2026):
// - Crossref api.crossref.org: no key; `mailto` joins the polite pool
//   (single-record 10 req/s, list 3 req/s; public pool 5 / 1). 429 =
//   throttle, honour Retry-After. Bibliographic metadata is factual;
//   abstracts remain publisher/author copyright — stored only as
//   returned metadata with attribution, never full text.
// - OpenAlex api.openalex.org: metadata CC0. Since Feb 2026 access is
//   a free API key with a daily usage budget ($1/day free key,
//   $0.10/day keyless per IP; search costs more than list/filter;
//   single-record lookups free); the legacy mailto polite pool was
//   retired and `mailto` is ignored. 429 on rate/budget exhaustion.
// - arXiv export.arxiv.org Atom API: no key; terms require at most
//   one request every 3 seconds, single connection, across all
//   machines under your control. Descriptive metadata is CC0; papers
//   themselves are NOT — we store metadata + links only and show
//   "Thank you to arXiv for use of its open access interoperability."
// - Semantic Scholar api.semanticscholar.org/graph/v1: optional key
//   (`x-api-key` header) gives a dedicated introductory 1 req/s pool;
//   keyless traffic shares a global pool and may be throttled.
//
// No Google Scholar / publisher scraping anywhere. Every response is
// Zod-validated (loose: unknown fields tolerated, known fields typed),
// requests time out, retries are bounded (429/5xx only, Retry-After
// honoured with a cap), per-provider pacing serializes arXiv, and a
// small in-memory TTL cache (single instance, documented) absorbs
// repeat lookups. Provider failure is an honest typed error — results
// are never fabricated or silently substituted.
import { z } from "zod";
import { env } from "../../config/env.js";
import { ApiError, NotFoundError, UnavailableError } from "../../shared/errors.js";
import {
  abstractFromInvertedIndex,
  classifyAccess,
  cleanIdentifiers,
  emptyPaper,
  normalizeArxivId,
  normalizeDoi,
  normalizeOpenAlexId,
  normalizeOrcid,
  normalizePaperType,
  stripMarkup,
  type NormalizedLocation,
  type NormalizedPaper,
  type Provider,
} from "./core.js";

export interface ProviderConfig {
  crossrefMailto?: string;
  openalexApiKey?: string;
  openalexMailto?: string;
  semanticScholarApiKey?: string;
  timeoutMs: number;
  baseUrls: Record<Provider, string>;
}

export function providerConfigFromEnv(): ProviderConfig {
  return {
    crossrefMailto: env.CROSSREF_MAILTO,
    openalexApiKey: env.OPENALEX_API_KEY,
    openalexMailto: env.OPENALEX_MAILTO,
    semanticScholarApiKey: env.SEMANTIC_SCHOLAR_API_KEY,
    timeoutMs: env.RESEARCH_PROVIDER_TIMEOUT_MS,
    baseUrls: {
      crossref: env.CROSSREF_API_BASE_URL ?? "https://api.crossref.org",
      openalex: env.OPENALEX_API_BASE_URL ?? "https://api.openalex.org",
      arxiv: env.ARXIV_API_BASE_URL ?? "https://export.arxiv.org",
      "semantic-scholar":
        env.SEMANTIC_SCHOLAR_API_BASE_URL ?? "https://api.semanticscholar.org",
    },
  };
}

export const PROVIDER_ATTRIBUTION: Record<Provider, string> = {
  crossref: "Metadata from Crossref (api.crossref.org).",
  openalex: "Metadata from OpenAlex (openalex.org), CC0.",
  arxiv:
    "Thank you to arXiv for use of its open access interoperability. Metadata CC0; papers remain their authors'.",
  "semantic-scholar":
    "Metadata from Semantic Scholar (semanticscholar.org), Allen Institute for AI.",
};

export interface ProviderStatus {
  provider: Provider;
  configured: boolean;
  mode: string;
  attribution: string;
  note: string;
}

/** Availability/config status — never includes secret values. */
export function providerStatuses(config: ProviderConfig): ProviderStatus[] {
  return [
    {
      provider: "crossref",
      configured: true,
      mode: config.crossrefMailto ? "polite-pool (mailto set)" : "public pool",
      attribution: PROVIDER_ATTRIBUTION.crossref,
      note: config.crossrefMailto
        ? "Polite pool rate limits apply."
        : "Set CROSSREF_MAILTO for polite-pool rate limits.",
    },
    {
      provider: "openalex",
      configured: true,
      mode: config.openalexApiKey ? "api-key (daily budget)" : "keyless (shared daily budget)",
      attribution: PROVIDER_ATTRIBUTION.openalex,
      note: config.openalexApiKey
        ? "Free-key daily budget applies; search costs more than list/filter."
        : "Set OPENALEX_API_KEY for a dedicated daily budget. Legacy mailto is ignored by OpenAlex.",
    },
    {
      provider: "arxiv",
      configured: true,
      mode: "no key; paced 1 request / 3s, single connection",
      attribution: PROVIDER_ATTRIBUTION.arxiv,
      note: "arXiv terms: max one request every three seconds.",
    },
    {
      provider: "semantic-scholar",
      configured: true,
      mode: config.semanticScholarApiKey
        ? "api-key (dedicated 1 req/s)"
        : "keyless (shared pool, may throttle)",
      attribution: PROVIDER_ATTRIBUTION["semantic-scholar"],
      note: config.semanticScholarApiKey
        ? "Dedicated introductory rate applies."
        : "Set SEMANTIC_SCHOLAR_API_KEY for a dedicated rate pool.",
    },
  ];
}

export class ProviderError extends ApiError {
  readonly provider: Provider;
  constructor(provider: Provider, status: number, code: string, message: string) {
    super(status, code, message);
    this.provider = provider;
  }
}

type FetchFn = typeof fetch;

interface CacheEntry {
  at: number;
  value: unknown;
}

const CACHE_TTL_MS = 10 * 60_000;
const CACHE_MAX = 500;

/** Minimum gap between request starts per provider (pacing). */
const MIN_INTERVAL_MS: Record<Provider, number> = {
  crossref: 120,
  openalex: 120,
  arxiv: 3_100,
  "semantic-scholar": 1_050,
};

export class ProviderClient {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly queues = new Map<Provider, Promise<unknown>>();
  private readonly lastStart = new Map<Provider, number>();

  constructor(
    private readonly config: ProviderConfig,
    private readonly fetchFn: FetchFn = fetch,
    private readonly sleep: (ms: number) => Promise<void> = (ms) =>
      new Promise((r) => setTimeout(r, ms)),
    private readonly now: () => number = Date.now,
  ) {}

  /** Serialize per provider (arXiv terms: single connection) + pace. */
  private async paced<T>(provider: Provider, fn: () => Promise<T>): Promise<T> {
    const previous = this.queues.get(provider) ?? Promise.resolve();
    const run = previous.then(async () => {
      const last = this.lastStart.get(provider) ?? 0;
      const wait = last + MIN_INTERVAL_MS[provider] - this.now();
      if (wait > 0) await this.sleep(wait);
      this.lastStart.set(provider, this.now());
      return fn();
    });
    // Keep the queue alive across failures without leaking rejections.
    this.queues.set(provider, run.catch(() => undefined));
    return run;
  }

  private async requestText(
    provider: Provider,
    url: string,
    headers: Record<string, string>,
  ): Promise<string> {
    const cacheKey = `${provider}:${url}`;
    const hit = this.cache.get(cacheKey);
    if (hit && this.now() - hit.at < CACHE_TTL_MS) return hit.value as string;
    const text = await this.paced(provider, async () => {
      let lastError: ProviderError | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
        try {
          const res = await this.fetchFn(url, {
            headers: {
              Accept: "application/json, application/atom+xml",
              "User-Agent": "APTIVERSE/1.0 (research metadata; contact via operator config)",
              ...headers,
            },
            signal: controller.signal,
            redirect: "follow",
          });
          if (res.status === 404) {
            throw new NotFoundError(
              "PROVIDER_NOT_FOUND",
              `${provider} has no record for that identifier.`,
            );
          }
          if (res.status === 429 || res.status >= 500) {
            const retryAfter = Number(res.headers.get("retry-after"));
            const waitMs = Math.min(
              Number.isFinite(retryAfter) && retryAfter > 0
                ? retryAfter * 1000
                : 500 * 2 ** attempt,
              5_000,
            );
            lastError = new ProviderError(
              provider,
              res.status === 429 ? 429 : 503,
              res.status === 429 ? "PROVIDER_RATE_LIMITED" : "PROVIDER_UNAVAILABLE",
              res.status === 429
                ? `${provider} rate limit or budget exhausted; retry later.`
                : `${provider} is temporarily unavailable.`,
            );
            if (attempt < 2) await this.sleep(waitMs);
            continue;
          }
          if (!res.ok) {
            throw new ProviderError(
              provider, 503, "PROVIDER_UNAVAILABLE",
              `${provider} returned HTTP ${res.status}.`,
            );
          }
          return await res.text();
        } catch (err) {
          if (err instanceof NotFoundError || err instanceof ProviderError) {
            if (err instanceof ProviderError && attempt < 2) continue;
            throw err;
          }
          const aborted = err instanceof Error && err.name === "AbortError";
          lastError = new ProviderError(
            provider, 503, "PROVIDER_UNAVAILABLE",
            aborted
              ? `${provider} did not respond within ${this.config.timeoutMs}ms.`
              : `${provider} could not be reached.`,
          );
          if (attempt < 2) await this.sleep(500 * 2 ** attempt);
        } finally {
          clearTimeout(timer);
        }
      }
      throw lastError ?? new UnavailableError("PROVIDER_UNAVAILABLE", "Provider unavailable.");
    });
    if (this.cache.size >= CACHE_MAX) this.cache.clear();
    this.cache.set(cacheKey, { at: this.now(), value: text });
    return text;
  }

  private async requestJson(
    provider: Provider,
    url: string,
    headers: Record<string, string> = {},
  ): Promise<unknown> {
    const text = await this.requestText(provider, url, headers);
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new ProviderError(
        provider, 503, "PROVIDER_BAD_RESPONSE",
        `${provider} returned a non-JSON response.`,
      );
    }
  }

  // -- Crossref ------------------------------------------------------------
  private crossrefUrl(path: string, params: Record<string, string> = {}): string {
    const url = new URL(`${this.config.baseUrls.crossref}${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    if (this.config.crossrefMailto) {
      url.searchParams.set("mailto", this.config.crossrefMailto);
    }
    return url.toString();
  }

  async crossrefByDoi(doi: string): Promise<NormalizedPaper> {
    const normalized = normalizeDoi(doi);
    if (!normalized) throw new NotFoundError("PROVIDER_NOT_FOUND", "Invalid DOI.");
    const json = await this.requestJson(
      "crossref",
      this.crossrefUrl(`/works/${encodeURIComponent(normalized)}`),
    );
    const parsed = crossrefWorkSchema.safeParse(
      (json as { message?: unknown })?.message ?? json,
    );
    if (!parsed.success) throw badResponse("crossref");
    return crossrefToPaper(parsed.data);
  }

  async crossrefSearch(query: string, limit: number): Promise<NormalizedPaper[]> {
    const json = await this.requestJson(
      "crossref",
      this.crossrefUrl("/works", {
        "query.bibliographic": query,
        rows: String(limit),
        select:
          "DOI,title,author,published,container-title,publisher,volume,issue,page,type,abstract,license,URL,is-referenced-by-count,subject,language",
      }),
    );
    const parsed = z
      .object({ message: z.object({ items: z.array(crossrefWorkSchema).default([]) }) })
      .safeParse(json);
    if (!parsed.success) throw badResponse("crossref");
    return parsed.data.message.items.map(crossrefToPaper);
  }

  // -- OpenAlex ------------------------------------------------------------
  private openalexUrl(path: string, params: Record<string, string> = {}): string {
    const url = new URL(`${this.config.baseUrls.openalex}${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    if (this.config.openalexApiKey) {
      url.searchParams.set("api_key", this.config.openalexApiKey);
    }
    return url.toString();
  }

  async openalexById(idOrDoi: string): Promise<NormalizedPaper> {
    const doi = normalizeDoi(idOrDoi);
    const wid = normalizeOpenAlexId(idOrDoi);
    const path = doi ? `/works/doi:${doi}` : wid ? `/works/${wid}` : null;
    if (!path) throw new NotFoundError("PROVIDER_NOT_FOUND", "Invalid OpenAlex id or DOI.");
    const json = await this.requestJson("openalex", this.openalexUrl(path));
    const parsed = openalexWorkSchema.safeParse(json);
    if (!parsed.success) throw badResponse("openalex");
    return openalexToPaper(parsed.data);
  }

  async openalexSearch(
    query: string,
    limit: number,
    filters: { yearFrom?: number; yearTo?: number; openAccessOnly?: boolean } = {},
  ): Promise<NormalizedPaper[]> {
    const filterParts: string[] = [];
    if (filters.yearFrom) filterParts.push(`from_publication_date:${filters.yearFrom}-01-01`);
    if (filters.yearTo) filterParts.push(`to_publication_date:${filters.yearTo}-12-31`);
    if (filters.openAccessOnly) filterParts.push("is_oa:true");
    const json = await this.requestJson(
      "openalex",
      this.openalexUrl("/works", {
        search: query,
        per_page: String(limit),
        ...(filterParts.length ? { filter: filterParts.join(",") } : {}),
      }),
    );
    const parsed = z
      .object({ results: z.array(openalexWorkSchema).default([]) })
      .safeParse(json);
    if (!parsed.success) throw badResponse("openalex");
    return parsed.data.results.map(openalexToPaper);
  }

  // -- arXiv ---------------------------------------------------------------
  async arxivById(id: string): Promise<NormalizedPaper> {
    const normalized = normalizeArxivId(id);
    if (!normalized) throw new NotFoundError("PROVIDER_NOT_FOUND", "Invalid arXiv id.");
    const url = `${this.config.baseUrls.arxiv}/api/query?id_list=${encodeURIComponent(normalized)}`;
    const text = await this.requestText("arxiv", url, {
      Accept: "application/atom+xml",
    });
    const papers = parseArxivAtom(text);
    if (papers.length === 0) {
      throw new NotFoundError("PROVIDER_NOT_FOUND", "arXiv has no record for that id.");
    }
    return papers[0];
  }

  async arxivSearch(query: string, limit: number): Promise<NormalizedPaper[]> {
    const url =
      `${this.config.baseUrls.arxiv}/api/query?search_query=${encodeURIComponent(`all:${query}`)}` +
      `&start=0&max_results=${limit}&sortBy=relevance&sortOrder=descending`;
    const text = await this.requestText("arxiv", url, {
      Accept: "application/atom+xml",
    });
    return parseArxivAtom(text);
  }

  // -- Semantic Scholar ------------------------------------------------------
  private s2Headers(): Record<string, string> {
    return this.config.semanticScholarApiKey
      ? { "x-api-key": this.config.semanticScholarApiKey }
      : {};
  }

  async semanticScholarById(id: string): Promise<NormalizedPaper> {
    const doi = normalizeDoi(id);
    const arxiv = normalizeArxivId(id);
    const ref = doi ? `DOI:${doi}` : arxiv ? `ARXIV:${arxiv}` : id.trim();
    const fields =
      "title,abstract,year,venue,publicationVenue,externalIds,authors,citationCount,openAccessPdf,url,publicationTypes,fieldsOfStudy";
    const url =
      `${this.config.baseUrls["semantic-scholar"]}/graph/v1/paper/` +
      `${encodeURIComponent(ref)}?fields=${fields}`;
    const json = await this.requestJson("semantic-scholar", url, this.s2Headers());
    const parsed = s2PaperSchema.safeParse(json);
    if (!parsed.success) throw badResponse("semantic-scholar");
    return s2ToPaper(parsed.data);
  }

  async semanticScholarSearch(query: string, limit: number): Promise<NormalizedPaper[]> {
    const fields =
      "title,abstract,year,venue,publicationVenue,externalIds,authors,citationCount,openAccessPdf,url,publicationTypes,fieldsOfStudy";
    const url =
      `${this.config.baseUrls["semantic-scholar"]}/graph/v1/paper/search` +
      `?query=${encodeURIComponent(query)}&limit=${limit}&fields=${fields}`;
    const json = await this.requestJson("semantic-scholar", url, this.s2Headers());
    const parsed = z.object({ data: z.array(s2PaperSchema).default([]) }).safeParse(json);
    if (!parsed.success) throw badResponse("semantic-scholar");
    return parsed.data.data.map(s2ToPaper);
  }

  /** Unified discovery search (external results, never persisted). */
  async discover(
    provider: Provider,
    query: string,
    limit: number,
    filters: { yearFrom?: number; yearTo?: number; openAccessOnly?: boolean } = {},
  ): Promise<NormalizedPaper[]> {
    switch (provider) {
      case "crossref":
        return this.crossrefSearch(query, limit);
      case "openalex":
        return this.openalexSearch(query, limit, filters);
      case "arxiv":
        return this.arxivSearch(query, limit);
      case "semantic-scholar":
        return this.semanticScholarSearch(query, limit);
    }
  }
}

function badResponse(provider: Provider): ProviderError {
  return new ProviderError(
    provider, 503, "PROVIDER_BAD_RESPONSE",
    `${provider} returned metadata in an unexpected shape.`,
  );
}

let singleton: ProviderClient | null = null;
export function providerClient(): ProviderClient {
  if (!singleton) singleton = new ProviderClient(providerConfigFromEnv());
  return singleton;
}

// ---------------------------------------------------------------------------
// Crossref mapping
// ---------------------------------------------------------------------------

const crossrefDateSchema = z
  .object({ "date-parts": z.array(z.array(z.number())).optional() })
  .passthrough()
  .optional();

const crossrefWorkSchema = z
  .object({
    DOI: z.string().optional(),
    title: z.array(z.string()).optional(),
    abstract: z.string().optional(),
    author: z
      .array(
        z
          .object({
            given: z.string().optional(),
            family: z.string().optional(),
            name: z.string().optional(),
            ORCID: z.string().optional(),
          })
          .passthrough(),
      )
      .optional(),
    published: crossrefDateSchema,
    "published-print": crossrefDateSchema,
    "published-online": crossrefDateSchema,
    issued: crossrefDateSchema,
    "container-title": z.array(z.string()).optional(),
    publisher: z.string().optional(),
    volume: z.string().optional(),
    issue: z.string().optional(),
    page: z.string().optional(),
    type: z.string().optional(),
    language: z.string().optional(),
    subject: z.array(z.string()).optional(),
    URL: z.string().optional(),
    "is-referenced-by-count": z.number().optional(),
    license: z
      .array(z.object({ URL: z.string().optional() }).passthrough())
      .optional(),
    link: z
      .array(
        z
          .object({
            URL: z.string().optional(),
            "content-type": z.string().optional(),
          })
          .passthrough(),
      )
      .optional(),
  })
  .passthrough();

type CrossrefWork = z.infer<typeof crossrefWorkSchema>;

function crossrefYear(work: CrossrefWork): { year: number | null; date: string | null } {
  const parts =
    work.published?.["date-parts"]?.[0] ??
    work["published-print"]?.["date-parts"]?.[0] ??
    work["published-online"]?.["date-parts"]?.[0] ??
    work.issued?.["date-parts"]?.[0];
  if (!parts?.[0]) return { year: null, date: null };
  const [y, m = 1, d = 1] = parts;
  return {
    year: y,
    date: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
  };
}

export function crossrefToPaper(work: CrossrefWork): NormalizedPaper {
  const { year, date } = crossrefYear(work);
  const doi = work.DOI ? normalizeDoi(work.DOI) : null;
  const licenseUrl = work.license?.[0]?.URL ?? null;
  const license = licenseUrl
    ? (licenseUrl.match(/licenses\/([a-z-]+)/i)?.[1]?.toUpperCase() ?? licenseUrl)
    : null;
  const locations: NormalizedLocation[] = [];
  if (doi) {
    locations.push({
      url: `https://doi.org/${doi}`, kind: "LANDING", license,
      isOpenAccess: false, source: "crossref",
    });
  }
  for (const link of work.link ?? []) {
    if (link.URL && /pdf/i.test(link["content-type"] ?? "")) {
      locations.push({
        url: link.URL, kind: "PDF", license,
        isOpenAccess: false, source: "crossref",
      });
    }
  }
  const paper = emptyPaper({
    title: stripMarkup(work.title?.[0] ?? ""),
    abstract: work.abstract ? stripMarkup(work.abstract) : "",
    year,
    publishedDate: date,
    venue: work["container-title"]?.[0] ?? null,
    publisher: work.publisher ?? null,
    volume: work.volume ?? null,
    issue: work.issue ?? null,
    pages: work.page ?? null,
    type: normalizePaperType(work.type),
    language: work.language ?? null,
    keywords: work.subject ?? [],
    citationCount: work["is-referenced-by-count"] ?? null,
    citationSource:
      work["is-referenced-by-count"] !== undefined ? "crossref" : null,
    license,
    sourceProvider: "crossref",
    sourceUrl: doi ? `https://doi.org/${doi}` : (work.URL ?? null),
    authors: (work.author ?? [])
      .map((a) => ({
        name: a.name ?? [a.given, a.family].filter(Boolean).join(" "),
        orcid: a.ORCID ? normalizeOrcid(a.ORCID) : null,
      }))
      .filter((a) => a.name.trim().length > 0),
    identifiers: cleanIdentifiers(doi ? [{ kind: "DOI", value: doi }] : []),
    locations,
    topics: work.subject ?? [],
  });
  paper.oaStatus = classifyAccess({ license, locations });
  return paper;
}

// ---------------------------------------------------------------------------
// OpenAlex mapping
// ---------------------------------------------------------------------------

const openalexWorkSchema = z
  .object({
    id: z.string().optional(),
    doi: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
    display_name: z.string().nullable().optional(),
    abstract_inverted_index: z
      .record(z.string(), z.array(z.number()))
      .nullable()
      .optional(),
    publication_year: z.number().nullable().optional(),
    publication_date: z.string().nullable().optional(),
    type: z.string().nullable().optional(),
    language: z.string().nullable().optional(),
    cited_by_count: z.number().optional(),
    open_access: z
      .object({
        is_oa: z.boolean().optional(),
        oa_url: z.string().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    primary_location: z
      .object({
        landing_page_url: z.string().nullable().optional(),
        pdf_url: z.string().nullable().optional(),
        license: z.string().nullable().optional(),
        source: z
          .object({
            display_name: z.string().nullable().optional(),
            host_organization_name: z.string().nullable().optional(),
          })
          .passthrough()
          .nullable()
          .optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    biblio: z
      .object({
        volume: z.string().nullable().optional(),
        issue: z.string().nullable().optional(),
        first_page: z.string().nullable().optional(),
        last_page: z.string().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    authorships: z
      .array(
        z
          .object({
            author: z
              .object({
                display_name: z.string().nullable().optional(),
                orcid: z.string().nullable().optional(),
              })
              .passthrough()
              .optional(),
          })
          .passthrough(),
      )
      .optional(),
    ids: z
      .object({
        doi: z.string().optional(),
        openalex: z.string().optional(),
        pmid: z.string().optional(),
      })
      .passthrough()
      .optional(),
    topics: z
      .array(z.object({ display_name: z.string().optional() }).passthrough())
      .optional(),
    keywords: z
      .array(z.object({ display_name: z.string().optional() }).passthrough())
      .optional(),
  })
  .passthrough();

type OpenAlexWork = z.infer<typeof openalexWorkSchema>;

export function openalexToPaper(work: OpenAlexWork): NormalizedPaper {
  const doi = work.doi ? normalizeDoi(work.doi) : null;
  const wid = work.id ? normalizeOpenAlexId(work.id) : null;
  const pmid = work.ids?.pmid
    ? work.ids.pmid.replace(/^https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\//i, "")
    : null;
  const isOa = Boolean(work.open_access?.is_oa);
  const license = work.primary_location?.license ?? null;
  const locations: NormalizedLocation[] = [];
  const landing = work.primary_location?.landing_page_url;
  const pdf = work.primary_location?.pdf_url;
  if (landing) {
    locations.push({
      url: landing, kind: "LANDING", license,
      isOpenAccess: isOa, source: "openalex",
    });
  }
  if (pdf) {
    locations.push({
      url: pdf, kind: "PDF", license,
      isOpenAccess: isOa, source: "openalex",
    });
  }
  if (work.open_access?.oa_url && work.open_access.oa_url !== pdf) {
    locations.push({
      url: work.open_access.oa_url, kind: "PDF", license,
      isOpenAccess: true, source: "openalex",
    });
  }
  const biblio = work.biblio;
  const pages = biblio?.first_page
    ? biblio.last_page && biblio.last_page !== biblio.first_page
      ? `${biblio.first_page}-${biblio.last_page}`
      : biblio.first_page
    : null;
  const paper = emptyPaper({
    title: work.title ?? work.display_name ?? "",
    abstract: abstractFromInvertedIndex(work.abstract_inverted_index),
    year: work.publication_year ?? null,
    publishedDate: work.publication_date ?? null,
    venue: work.primary_location?.source?.display_name ?? null,
    publisher: work.primary_location?.source?.host_organization_name ?? null,
    volume: biblio?.volume ?? null,
    issue: biblio?.issue ?? null,
    pages,
    type: normalizePaperType(work.type),
    language: work.language ?? null,
    keywords: (work.keywords ?? [])
      .map((k) => k.display_name ?? "")
      .filter(Boolean),
    citationCount: work.cited_by_count ?? null,
    citationSource: work.cited_by_count !== undefined ? "openalex" : null,
    license,
    sourceProvider: "openalex",
    sourceUrl: doi
      ? `https://doi.org/${doi}`
      : wid
        ? `https://openalex.org/${wid}`
        : null,
    authors: (work.authorships ?? [])
      .map((a) => ({
        name: a.author?.display_name ?? "",
        orcid: a.author?.orcid ? normalizeOrcid(a.author.orcid) : null,
      }))
      .filter((a) => a.name.trim().length > 0),
    identifiers: cleanIdentifiers([
      ...(doi ? [{ kind: "DOI" as const, value: doi }] : []),
      ...(wid ? [{ kind: "OPENALEX" as const, value: wid }] : []),
      ...(pmid ? [{ kind: "PMID" as const, value: pmid }] : []),
    ]),
    locations,
    topics: (work.topics ?? []).map((t) => t.display_name ?? "").filter(Boolean),
  });
  paper.oaStatus = classifyAccess({ license, locations, providerOa: isOa });
  return paper;
}

// ---------------------------------------------------------------------------
// arXiv Atom mapping (defensive parse: no DOCTYPE/ENTITY trust, bounded)
// ---------------------------------------------------------------------------

function xmlText(block: string, tag: string): string | null {
  const match = new RegExp(
    `<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`,
  ).exec(block);
  if (!match) return null;
  return stripMarkup(
    match[1]
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, "&"),
  );
}

export function parseArxivAtom(xml: string): NormalizedPaper[] {
  if (xml.length > 5_000_000) {
    throw new ProviderError(
      "arxiv", 503, "PROVIDER_BAD_RESPONSE", "arXiv response too large.",
    );
  }
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
    throw new ProviderError(
      "arxiv", 503, "PROVIDER_BAD_RESPONSE",
      "arXiv response contained a DOCTYPE/ENTITY declaration; refused.",
    );
  }
  const entries = xml.split(/<entry>/).slice(1);
  const papers: NormalizedPaper[] = [];
  for (const entry of entries) {
    const block = entry.split(/<\/entry>/)[0];
    const idRaw = xmlText(block, "id") ?? "";
    // arXiv error entries carry an api/errors id and no real paper.
    if (/arxiv\.org\/api\/errors/i.test(idRaw)) continue;
    const arxivId = normalizeArxivId(idRaw);
    const title = xmlText(block, "title") ?? "";
    if (!arxivId || !title) continue;
    const published = xmlText(block, "published");
    const year = published ? Number(published.slice(0, 4)) : null;
    const authors = [...block.matchAll(/<author>([\s\S]*?)<\/author>/g)]
      .map((m) => xmlText(m[1], "name") ?? "")
      .filter(Boolean)
      .map((name) => ({ name, orcid: null }));
    const categories = [
      ...block.matchAll(/<category[^>]*term="([^"]+)"/g),
    ].map((m) => m[1]);
    const journalDoi = xmlText(block, "arxiv:doi");
    const journalRef = xmlText(block, "arxiv:journal_ref");
    const locations: NormalizedLocation[] = [
      {
        url: `https://arxiv.org/abs/${arxivId}`, kind: "LANDING",
        license: null, isOpenAccess: true, source: "arxiv",
      },
      {
        url: `https://arxiv.org/pdf/${arxivId}`, kind: "PDF",
        license: null, isOpenAccess: true, source: "arxiv",
      },
    ];
    const paper = emptyPaper({
      title,
      abstract: xmlText(block, "summary") ?? "",
      year: year && Number.isFinite(year) ? year : null,
      publishedDate: published ? published.slice(0, 10) : null,
      venue: journalRef,
      type: "preprint",
      keywords: categories,
      sourceProvider: "arxiv",
      sourceUrl: `https://arxiv.org/abs/${arxivId}`,
      authors,
      identifiers: cleanIdentifiers([
        { kind: "ARXIV", value: arxivId },
        ...(journalDoi ? [{ kind: "DOI" as const, value: journalDoi }] : []),
      ]),
      locations,
      topics: categories,
    });
    // arXiv copies are freely readable at arXiv; the paper's own
    // license varies, so OPEN_ACCESS here means free-to-read at source.
    paper.oaStatus = "OPEN_ACCESS";
    papers.push(paper);
  }
  return papers;
}

// ---------------------------------------------------------------------------
// Semantic Scholar mapping
// ---------------------------------------------------------------------------

const s2PaperSchema = z
  .object({
    paperId: z.string().optional(),
    title: z.string().nullable().optional(),
    abstract: z.string().nullable().optional(),
    year: z.number().nullable().optional(),
    venue: z.string().nullable().optional(),
    publicationVenue: z
      .object({ name: z.string().nullable().optional() })
      .passthrough()
      .nullable()
      .optional(),
    externalIds: z
      .object({
        DOI: z.string().optional(),
        ArXiv: z.string().optional(),
        PubMed: z.string().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    authors: z
      .array(z.object({ name: z.string().optional() }).passthrough())
      .optional(),
    citationCount: z.number().optional(),
    openAccessPdf: z
      .object({ url: z.string().nullable().optional() })
      .passthrough()
      .nullable()
      .optional(),
    url: z.string().nullable().optional(),
    publicationTypes: z.array(z.string()).nullable().optional(),
    fieldsOfStudy: z.array(z.string()).nullable().optional(),
  })
  .passthrough();

type S2Paper = z.infer<typeof s2PaperSchema>;

export function s2ToPaper(work: S2Paper): NormalizedPaper {
  const locations: NormalizedLocation[] = [];
  if (work.url) {
    locations.push({
      url: work.url, kind: "LANDING", license: null,
      isOpenAccess: false, source: "semantic-scholar",
    });
  }
  if (work.openAccessPdf?.url) {
    locations.push({
      url: work.openAccessPdf.url, kind: "PDF", license: null,
      isOpenAccess: true, source: "semantic-scholar",
    });
  }
  const paper = emptyPaper({
    title: work.title ?? "",
    abstract: work.abstract ?? "",
    year: work.year ?? null,
    venue: work.publicationVenue?.name ?? work.venue ?? null,
    type: normalizePaperType(work.publicationTypes?.[0]),
    keywords: work.fieldsOfStudy ?? [],
    citationCount: work.citationCount ?? null,
    citationSource: work.citationCount !== undefined ? "semantic-scholar" : null,
    sourceProvider: "semantic-scholar",
    sourceUrl: work.url ?? null,
    authors: (work.authors ?? [])
      .map((a) => ({ name: a.name ?? "", orcid: null }))
      .filter((a) => a.name.trim().length > 0),
    identifiers: cleanIdentifiers([
      ...(work.paperId
        ? [{ kind: "SEMANTIC_SCHOLAR" as const, value: work.paperId }]
        : []),
      ...(work.externalIds?.DOI
        ? [{ kind: "DOI" as const, value: work.externalIds.DOI }]
        : []),
      ...(work.externalIds?.ArXiv
        ? [{ kind: "ARXIV" as const, value: work.externalIds.ArXiv }]
        : []),
      ...(work.externalIds?.PubMed
        ? [{ kind: "PMID" as const, value: work.externalIds.PubMed }]
        : []),
    ]),
    locations,
    topics: work.fieldsOfStudy ?? [],
  });
  paper.oaStatus = classifyAccess({
    locations,
    providerOa: Boolean(work.openAccessPdf?.url),
  });
  return paper;
}
