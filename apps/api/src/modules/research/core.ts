// B13 research core: pure domain rules (no DB, no network).
// Identifier normalization, BibTeX/RIS parse+generate, CSL-JSON export,
// citation formatters (APA/MLA/Chicago/IEEE/Harvard/Vancouver), dedupe
// matching, open-access classification, and the scaled dot-product
// attention calculator shared with the P13 frontend tool.
//
// Citation.js was evaluated (MIT, modular @citation-js/* 0.9.x,
// citeproc-js under CPAL 1.0 for CSL styles): it is not installed in
// this workspace, and adding a CSL XML interpreter + style bundle for
// six fixed styles was judged heavier than deterministic hand
// formatters over canonical metadata. Formatters NEVER invent missing
// fields — absent data is omitted and reported in `missingFields`.
// See docs/backend/B13/model-reuse-audit.md.

export const OA_STATUSES = [
  "OPEN_ACCESS",
  "EXTERNAL_ACCESS",
  "PRIVATE_UPLOAD",
  "METADATA_ONLY",
  "RESTRICTED",
  "UNKNOWN",
] as const;
export type OaStatus = (typeof OA_STATUSES)[number];

export const IDENTIFIER_KINDS = [
  "DOI",
  "ARXIV",
  "OPENALEX",
  "SEMANTIC_SCHOLAR",
  "PMID",
  "ISBN",
  "URL",
] as const;
export type IdentifierKind = (typeof IDENTIFIER_KINDS)[number];

export const PAPER_TYPES = [
  "journal-article",
  "conference-paper",
  "preprint",
  "book",
  "book-chapter",
  "review",
  "dataset",
  "other",
] as const;
export type PaperType = (typeof PAPER_TYPES)[number];

export const LIBRARY_STATUSES = [
  "TO_READ",
  "READING",
  "COMPLETED",
  "ARCHIVED",
] as const;
export type LibraryStatus = (typeof LIBRARY_STATUSES)[number];

export const ANNOTATION_KINDS = [
  "HIGHLIGHT",
  "UNDERLINE",
  "COMMENT",
  "AREA",
  "OBSERVATION",
] as const;
export type AnnotationKind = (typeof ANNOTATION_KINDS)[number];

export const CITATION_STYLES = [
  "apa",
  "mla",
  "chicago",
  "ieee",
  "harvard",
  "vancouver",
] as const;
export type CitationStyle = (typeof CITATION_STYLES)[number];

export const PROVIDERS = [
  "crossref",
  "openalex",
  "arxiv",
  "semantic-scholar",
] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface NormalizedAuthor {
  name: string;
  orcid: string | null;
}

export interface NormalizedIdentifier {
  kind: IdentifierKind;
  value: string;
}

export interface NormalizedLocation {
  url: string;
  kind: "LANDING" | "PDF";
  license: string | null;
  isOpenAccess: boolean;
  source: string;
}

/** Provider/manual/import record after normalization, before persist. */
export interface NormalizedPaper {
  title: string;
  abstract: string;
  year: number | null;
  publishedDate: string | null; // ISO date
  venue: string | null;
  publisher: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  type: PaperType;
  language: string | null;
  keywords: string[];
  citationCount: number | null;
  citationSource: string | null;
  oaStatus: OaStatus;
  license: string | null;
  sourceProvider: string;
  sourceUrl: string | null;
  authors: NormalizedAuthor[];
  identifiers: NormalizedIdentifier[];
  locations: NormalizedLocation[];
  topics: string[];
}

export function emptyPaper(partial: Partial<NormalizedPaper>): NormalizedPaper {
  return {
    title: "",
    abstract: "",
    year: null,
    publishedDate: null,
    venue: null,
    publisher: null,
    volume: null,
    issue: null,
    pages: null,
    type: "other",
    language: null,
    keywords: [],
    citationCount: null,
    citationSource: null,
    oaStatus: "UNKNOWN",
    license: null,
    sourceProvider: "manual",
    sourceUrl: null,
    authors: [],
    identifiers: [],
    locations: [],
    topics: [],
    ...partial,
  };
}

// ---------------------------------------------------------------------------
// Identifier normalization + validation
// ---------------------------------------------------------------------------

const DOI_RE = /^10\.\d{4,9}\/\S+$/;

/** Normalize a DOI from bare / doi: / doi.org URL forms. Null if invalid. */
export function normalizeDoi(raw: string): string | null {
  let v = raw.trim();
  v = v.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  v = v.replace(/^doi:\s*/i, "");
  v = decodeURIComponentSafe(v).trim().replace(/[.,;]+$/, "");
  const lower = v.toLowerCase();
  return DOI_RE.test(lower) ? lower : null;
}

function decodeURIComponentSafe(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

const ARXIV_NEW_RE = /^(\d{4})\.(\d{4,5})(v\d+)?$/;
const ARXIV_OLD_RE = /^([a-z-]+(?:\.[a-z]{2})?)\/(\d{7})(v\d+)?$/i;

/** Normalize an arXiv id (bare, arXiv: prefix, abs/pdf URL). Version stripped. */
export function normalizeArxivId(raw: string): string | null {
  let v = raw.trim();
  v = v.replace(/^https?:\/\/(www\.)?arxiv\.org\/(abs|pdf)\//i, "");
  v = v.replace(/\.pdf$/i, "");
  v = v.replace(/^arxiv:\s*/i, "").trim();
  const fresh = v.match(ARXIV_NEW_RE);
  if (fresh) {
    const month = Number(fresh[1].slice(2));
    if (month < 1 || month > 12) return null;
    return `${fresh[1]}.${fresh[2]}`;
  }
  const old = v.match(ARXIV_OLD_RE);
  if (old) return `${old[1].toLowerCase()}/${old[2]}`;
  return null;
}

/** ORCID iD with ISO 7064 MOD 11-2 check digit validation. */
export function normalizeOrcid(raw: string): string | null {
  let v = raw.trim().replace(/^https?:\/\/orcid\.org\//i, "");
  v = v.replace(/\s+/g, "").toUpperCase();
  if (/^\d{15}[\dX]$/.test(v)) {
    v = `${v.slice(0, 4)}-${v.slice(4, 8)}-${v.slice(8, 12)}-${v.slice(12)}`;
  }
  if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(v)) return null;
  const digits = v.replace(/-/g, "");
  let total = 0;
  for (let i = 0; i < 15; i++) total = (total + Number(digits[i])) * 2;
  const check = (12 - (total % 11)) % 11;
  const expected = check === 10 ? "X" : String(check);
  return digits[15] === expected ? v : null;
}

export function normalizeOpenAlexId(raw: string): string | null {
  const v = raw.trim().replace(/^https?:\/\/openalex\.org\//i, "");
  return /^W\d+$/i.test(v) ? v.toUpperCase() : null;
}

export function normalizePmid(raw: string): string | null {
  const v = raw.trim().replace(/^pmid:\s*/i, "");
  return /^\d{1,9}$/.test(v) ? v : null;
}

export function normalizeIsbn(raw: string): string | null {
  const v = raw.trim().replace(/^isbn:?\s*/i, "").replace(/[-\s]/g, "").toUpperCase();
  return /^(97[89])?\d{9}[\dX]$/.test(v) ? v : null;
}

/** Normalize any identifier by kind; null when invalid for that kind. */
export function normalizeIdentifier(
  kind: IdentifierKind,
  value: string,
): string | null {
  switch (kind) {
    case "DOI":
      return normalizeDoi(value);
    case "ARXIV":
      return normalizeArxivId(value);
    case "OPENALEX":
      return normalizeOpenAlexId(value);
    case "PMID":
      return normalizePmid(value);
    case "ISBN":
      return normalizeIsbn(value);
    case "SEMANTIC_SCHOLAR": {
      const v = value.trim();
      return /^[0-9a-f]{40}$/i.test(v) ? v.toLowerCase() : null;
    }
    case "URL": {
      try {
        const u = new URL(value.trim());
        if (u.protocol !== "https:" && u.protocol !== "http:") return null;
        u.hash = "";
        return u.toString().replace(/\/$/, "");
      } catch {
        return null;
      }
    }
  }
}

/** Dedupe + normalize an identifier list, dropping invalid entries. */
export function cleanIdentifiers(
  list: NormalizedIdentifier[],
): NormalizedIdentifier[] {
  const seen = new Set<string>();
  const out: NormalizedIdentifier[] = [];
  for (const item of list) {
    const value = normalizeIdentifier(item.kind, item.value);
    if (!value) continue;
    const key = `${item.kind}:${value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: item.kind, value });
  }
  return out;
}

export function identifierOf(
  paper: Pick<NormalizedPaper, "identifiers">,
  kind: IdentifierKind,
): string | null {
  return paper.identifiers.find((i) => i.kind === kind)?.value ?? null;
}

// ---------------------------------------------------------------------------
// Names / titles
// ---------------------------------------------------------------------------

export function normalizeAuthorName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeTitle(title: string): string {
  return normalizeAuthorName(title);
}

/** Split "Family, Given" or "Given Family" into parts (best effort). */
export function splitName(name: string): { family: string; given: string } {
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.includes(",")) {
    const [family, ...rest] = clean.split(",");
    return { family: family.trim(), given: rest.join(",").trim() };
  }
  const parts = clean.split(" ");
  if (parts.length === 1) return { family: clean, given: "" };
  // Particles stay with the family name (van der, de, von, bin, al-).
  const particles = new Set(["van", "von", "de", "der", "den", "bin", "al", "le", "di"]);
  let familyStart = parts.length - 1;
  while (familyStart > 1 && particles.has(parts[familyStart - 1].toLowerCase())) {
    familyStart -= 1;
  }
  return {
    family: parts.slice(familyStart).join(" "),
    given: parts.slice(0, familyStart).join(" "),
  };
}

export function initials(given: string): string {
  return given
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((p) => `${p[0].toUpperCase()}.`)
    .join(" ");
}

// ---------------------------------------------------------------------------
// Open-access / license classification
// ---------------------------------------------------------------------------

const OA_LICENSE_RE =
  /^(cc[-\s]?by|cc0|public domain|mit|apache|bsd)/i;

export function isOpenLicense(license: string | null | undefined): boolean {
  return Boolean(license && OA_LICENSE_RE.test(license.trim()));
}

/**
 * Classify access from evidence only. A PDF link alone is NOT proof of
 * open access (it may be a publisher copy); an OA flag or open license
 * is. Restricted is only ever set by admin action, never inferred here.
 */
export function classifyAccess(input: {
  license?: string | null;
  locations?: NormalizedLocation[];
  providerOa?: boolean | null;
  hasPrivateUpload?: boolean;
}): OaStatus {
  const locations = input.locations ?? [];
  const oaLocation = locations.some(
    (l) => l.isOpenAccess || isOpenLicense(l.license),
  );
  if (input.providerOa || oaLocation || isOpenLicense(input.license)) {
    return "OPEN_ACCESS";
  }
  if (input.hasPrivateUpload) return "PRIVATE_UPLOAD";
  if (locations.length > 0) return "EXTERNAL_ACCESS";
  return "METADATA_ONLY";
}

/** Normalize provider work types into the canonical vocabulary. */
export function normalizePaperType(raw: string | null | undefined): PaperType {
  const v = (raw ?? "").toLowerCase().replace(/[_\s]+/g, "-");
  if (["journal-article", "article", "journal"].includes(v)) return "journal-article";
  if (
    ["proceedings-article", "conference-paper", "conference", "proceedings"].includes(v)
  ) {
    return "conference-paper";
  }
  if (["posted-content", "preprint", "arxiv"].includes(v)) return "preprint";
  if (["book", "monograph", "edited-book"].includes(v)) return "book";
  if (["book-chapter", "chapter"].includes(v)) return "book-chapter";
  if (["review", "review-article"].includes(v)) return "review";
  if (["dataset", "data"].includes(v)) return "dataset";
  return "other";
}

// ---------------------------------------------------------------------------
// Dedupe matching: exact identifier > fuzzy (title+year+first author).
// Title alone is NEVER identical — same-title different papers exist.
// ---------------------------------------------------------------------------

export interface DedupeCandidate {
  id: string;
  title: string;
  year: number | null;
  firstAuthor: string | null;
  identifiers: NormalizedIdentifier[];
}

export interface DedupeMatch {
  paperId: string;
  kind: "exact-identifier" | "fuzzy";
  score: number;
  matchedIdentifier?: NormalizedIdentifier;
  reason: string;
}

/** Jaccard similarity over normalized title tokens (0..1). */
export function titleSimilarity(a: string, b: string): number {
  const ta = new Set(normalizeTitle(a).split(" ").filter(Boolean));
  const tb = new Set(normalizeTitle(b).split(" ").filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  return inter / (ta.size + tb.size - inter);
}

export function findDedupeMatch(
  candidate: NormalizedPaper,
  existing: DedupeCandidate[],
): DedupeMatch | null {
  const ids = cleanIdentifiers(candidate.identifiers);
  for (const row of existing) {
    const rowIds = new Set(
      cleanIdentifiers(row.identifiers).map((i) => `${i.kind}:${i.value}`),
    );
    for (const id of ids) {
      if (rowIds.has(`${id.kind}:${id.value}`)) {
        return {
          paperId: row.id,
          kind: "exact-identifier",
          score: 1,
          matchedIdentifier: id,
          reason: `Same ${id.kind} identifier (${id.value}).`,
        };
      }
    }
  }
  const firstAuthor = candidate.authors[0]
    ? normalizeAuthorName(splitName(candidate.authors[0].name).family)
    : null;
  let best: DedupeMatch | null = null;
  for (const row of existing) {
    const sim = titleSimilarity(candidate.title, row.title);
    if (sim < 0.9) continue;
    const yearOk =
      candidate.year !== null && row.year !== null
        ? Math.abs(candidate.year - row.year) <= 1
        : false;
    const authorOk = Boolean(
      firstAuthor &&
        row.firstAuthor &&
        normalizeAuthorName(splitName(row.firstAuthor).family) === firstAuthor,
    );
    // Fuzzy requires title + (year AND first author). Title alone, or
    // title + only one corroborator, is flagged nowhere as identical.
    if (!yearOk || !authorOk) continue;
    const score = Math.round(sim * 100) / 100;
    if (!best || score > best.score) {
      best = {
        paperId: row.id,
        kind: "fuzzy",
        score,
        reason:
          "Near-identical title with matching year and first author. " +
          "Confirm reuse explicitly; fuzzy matches are never auto-merged.",
      };
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// BibTeX parse + generate
// ---------------------------------------------------------------------------

export interface BibtexEntry {
  entryType: string;
  key: string;
  fields: Record<string, string>;
}

export interface ParseResult<T> {
  records: T[];
  errors: Array<{ index: number; message: string }>;
}

const BIBTEX_TYPE_TO_PAPER: Record<string, PaperType> = {
  article: "journal-article",
  inproceedings: "conference-paper",
  conference: "conference-paper",
  book: "book",
  incollection: "book-chapter",
  inbook: "book-chapter",
  misc: "preprint",
  unpublished: "preprint",
  techreport: "other",
  phdthesis: "other",
  mastersthesis: "other",
};

function bibtexUnescape(value: string): string {
  return value
    .replace(/\\([&%$#_{}])/g, "$1")
    .replace(/\\textbackslash\{\}/g, "\\")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function bibtexEscape(value: string): string {
  return value
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([&%$#_])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");
}

/** Bounded BibTeX parser: entries, nested braces, quoted/bare values. */
export function parseBibtex(text: string, maxEntries = 200): ParseResult<BibtexEntry> {
  const records: BibtexEntry[] = [];
  const errors: ParseResult<BibtexEntry>["errors"] = [];
  let i = 0;
  let index = 0;
  const n = text.length;
  while (i < n) {
    const at = text.indexOf("@", i);
    if (at === -1) break;
    const typeMatch = /^@([A-Za-z]+)\s*\{/.exec(text.slice(at, at + 40));
    if (!typeMatch) {
      i = at + 1;
      continue;
    }
    const entryType = typeMatch[1].toLowerCase();
    const pos = at + typeMatch[0].length;
    // Find matching close brace for the entry body.
    let depth = 1;
    let end = pos;
    while (end < n && depth > 0) {
      if (text[end] === "{") depth += 1;
      else if (text[end] === "}") depth -= 1;
      end += 1;
    }
    if (depth !== 0) {
      errors.push({ index, message: "Unbalanced braces in BibTeX entry." });
      break;
    }
    const body = text.slice(pos, end - 1);
    i = end;
    if (["comment", "preamble", "string"].includes(entryType)) continue;
    index += 1;
    if (records.length >= maxEntries) {
      errors.push({ index, message: `Entry limit (${maxEntries}) exceeded.` });
      break;
    }
    const comma = body.indexOf(",");
    if (comma === -1) {
      errors.push({ index: index - 1, message: "BibTeX entry has no fields." });
      continue;
    }
    const key = body.slice(0, comma).trim();
    const fields: Record<string, string> = {};
    let rest = body.slice(comma + 1);
    while (rest.trim().length > 0) {
      const fieldMatch = /^\s*([A-Za-z][A-Za-z0-9_-]*)\s*=\s*/.exec(rest);
      if (!fieldMatch) {
        // Skip to next comma at depth 0 to stay bounded and forgiving.
        const next = rest.indexOf(",");
        if (next === -1) break;
        rest = rest.slice(next + 1);
        continue;
      }
      const field = fieldMatch[1].toLowerCase();
      rest = rest.slice(fieldMatch[0].length);
      let value = "";
      if (rest.startsWith("{")) {
        let d = 0;
        let j = 0;
        while (j < rest.length) {
          if (rest[j] === "{") d += 1;
          else if (rest[j] === "}") {
            d -= 1;
            if (d === 0) break;
          }
          j += 1;
        }
        value = rest.slice(1, j);
        rest = rest.slice(j + 1);
      } else if (rest.startsWith('"')) {
        const close = rest.indexOf('"', 1);
        if (close === -1) {
          value = rest.slice(1);
          rest = "";
        } else {
          value = rest.slice(1, close);
          rest = rest.slice(close + 1);
        }
      } else {
        const bare = /^[^,}\s]+/.exec(rest);
        value = bare ? bare[0] : "";
        rest = rest.slice(value.length);
      }
      fields[field] = bibtexUnescape(value);
      const sep = /^\s*,/.exec(rest);
      if (sep) rest = rest.slice(sep[0].length);
      else if (rest.trim().length > 0 && !/^\s*[A-Za-z]/.test(rest)) {
        const next = rest.indexOf(",");
        if (next === -1) break;
        rest = rest.slice(next + 1);
      }
      void pos;
    }
    if (!fields.title) {
      errors.push({ index: index - 1, message: "BibTeX entry is missing a title." });
      continue;
    }
    records.push({ entryType, key, fields });
  }
  return { records, errors };
}

export function bibtexToPaper(entry: BibtexEntry): NormalizedPaper {
  const f = entry.fields;
  const authors = (f.author ?? "")
    .split(/\s+and\s+/i)
    .map((a) => a.trim())
    .filter(Boolean)
    .map((name) => ({ name, orcid: null }));
  const identifiers: NormalizedIdentifier[] = [];
  if (f.doi) identifiers.push({ kind: "DOI", value: f.doi });
  const arxivRaw = f.eprint && /arxiv/i.test(f.archiveprefix ?? "arxiv")
    ? f.eprint
    : f.arxiv;
  if (arxivRaw) identifiers.push({ kind: "ARXIV", value: arxivRaw });
  if (f.isbn) identifiers.push({ kind: "ISBN", value: f.isbn });
  if (f.pmid) identifiers.push({ kind: "PMID", value: f.pmid });
  const year = f.year ? Number.parseInt(f.year, 10) : NaN;
  const locations: NormalizedLocation[] = [];
  if (f.url) {
    locations.push({
      url: f.url, kind: "LANDING", license: null,
      isOpenAccess: false, source: "bibtex",
    });
  }
  const paper = emptyPaper({
    title: f.title ?? "",
    abstract: f.abstract ?? "",
    year: Number.isFinite(year) ? year : null,
    venue: f.journal ?? f.booktitle ?? null,
    publisher: f.publisher ?? null,
    volume: f.volume ?? null,
    issue: f.number ?? null,
    pages: f.pages ? f.pages.replace(/--/g, "-") : null,
    type: BIBTEX_TYPE_TO_PAPER[entry.entryType] ?? "other",
    language: f.language ?? null,
    keywords: (f.keywords ?? "").split(/[,;]/).map((k) => k.trim()).filter(Boolean),
    sourceProvider: "bibtex",
    sourceUrl: f.url ?? null,
    authors,
    identifiers: cleanIdentifiers(identifiers),
    locations,
  });
  paper.oaStatus = classifyAccess({ locations });
  return paper;
}

/** Deterministic citation key: firstauthorfamily + year + first title word. */
export function citationKeyFor(
  paper: Pick<NormalizedPaper, "title" | "year" | "authors">,
  taken: Set<string> = new Set(),
): string {
  const family = paper.authors[0]
    ? normalizeAuthorName(splitName(paper.authors[0].name).family).replace(/\s+/g, "")
    : "anon";
  const word =
    normalizeTitle(paper.title)
      .split(" ")
      .find((w) => w.length > 2 && !["the", "and", "for", "with"].includes(w)) ??
    "paper";
  const base = `${family}${paper.year ?? "nd"}${word}`;
  if (!taken.has(base)) {
    taken.add(base);
    return base;
  }
  for (const suffix of "abcdefghijklmnopqrstuvwxyz") {
    const candidate = `${base}${suffix}`;
    if (!taken.has(candidate)) {
      taken.add(candidate);
      return candidate;
    }
  }
  let n = 2;
  while (taken.has(`${base}${n}`)) n += 1;
  const candidate = `${base}${n}`;
  taken.add(candidate);
  return candidate;
}

const PAPER_TYPE_TO_BIBTEX: Record<PaperType, string> = {
  "journal-article": "article",
  "conference-paper": "inproceedings",
  preprint: "misc",
  book: "book",
  "book-chapter": "incollection",
  review: "article",
  dataset: "misc",
  other: "misc",
};

export function paperToBibtex(
  paper: NormalizedPaper,
  taken: Set<string> = new Set(),
): string {
  const key = citationKeyFor(paper, taken);
  const fields: Array<[string, string]> = [];
  const add = (name: string, value: string | null | undefined) => {
    if (value) fields.push([name, bibtexEscape(value)]);
  };
  add("title", paper.title);
  if (paper.authors.length) {
    add(
      "author",
      paper.authors
        .map((a) => {
          const { family, given } = splitName(a.name);
          return given ? `${family}, ${given}` : family;
        })
        .join(" and "),
    );
  }
  if (paper.type === "journal-article" || paper.type === "review") {
    add("journal", paper.venue);
  } else if (paper.type === "conference-paper" || paper.type === "book-chapter") {
    add("booktitle", paper.venue);
  } else if (paper.venue) {
    add("howpublished", paper.venue);
  }
  add("year", paper.year ? String(paper.year) : null);
  add("volume", paper.volume);
  add("number", paper.issue);
  add("pages", paper.pages ? paper.pages.replace(/-/g, "--") : null);
  add("publisher", paper.publisher);
  add("doi", identifierOf(paper, "DOI"));
  const arxiv = identifierOf(paper, "ARXIV");
  if (arxiv) {
    fields.push(["eprint", arxiv]);
    fields.push(["archivePrefix", "arXiv"]);
  }
  add("isbn", identifierOf(paper, "ISBN"));
  add("url", paper.sourceUrl);
  if (paper.keywords.length) add("keywords", paper.keywords.join(", "));
  if (paper.abstract) add("abstract", paper.abstract);
  const body = fields.map(([k, v]) => `  ${k} = {${v}}`).join(",\n");
  return `@${PAPER_TYPE_TO_BIBTEX[paper.type]}{${key},\n${body}\n}`;
}

// ---------------------------------------------------------------------------
// RIS parse + generate
// ---------------------------------------------------------------------------

const RIS_TYPE_TO_PAPER: Record<string, PaperType> = {
  JOUR: "journal-article",
  CONF: "conference-paper",
  CPAPER: "conference-paper",
  BOOK: "book",
  CHAP: "book-chapter",
  GEN: "other",
  RPRT: "other",
  THES: "other",
  DATA: "dataset",
};

const PAPER_TYPE_TO_RIS: Record<PaperType, string> = {
  "journal-article": "JOUR",
  "conference-paper": "CONF",
  preprint: "GEN",
  book: "BOOK",
  "book-chapter": "CHAP",
  review: "JOUR",
  dataset: "DATA",
  other: "GEN",
};

export function parseRis(text: string, maxEntries = 200): ParseResult<NormalizedPaper> {
  const records: NormalizedPaper[] = [];
  const errors: ParseResult<NormalizedPaper>["errors"] = [];
  const chunks = text.split(/^ER\s*-.*$/m);
  let index = 0;
  for (const chunk of chunks) {
    const lines = chunk.split(/\r?\n/).filter((l) => /^[A-Z][A-Z0-9]\s*-/.test(l));
    if (lines.length === 0) continue;
    index += 1;
    if (records.length >= maxEntries) {
      errors.push({ index: index - 1, message: `Entry limit (${maxEntries}) exceeded.` });
      break;
    }
    const tags = new Map<string, string[]>();
    for (const line of lines) {
      const tag = line.slice(0, 2);
      const value = line.slice(line.indexOf("-") + 1).trim();
      const list = tags.get(tag) ?? [];
      list.push(value);
      tags.set(tag, list);
    }
    const first = (tag: string) => tags.get(tag)?.[0] ?? null;
    const title = first("TI") ?? first("T1") ?? "";
    if (!title) {
      errors.push({ index: index - 1, message: "RIS record is missing a title (TI)." });
      continue;
    }
    const yearRaw = first("PY") ?? first("Y1") ?? "";
    const yearMatch = /(\d{4})/.exec(yearRaw);
    const identifiers: NormalizedIdentifier[] = [];
    if (first("DO")) identifiers.push({ kind: "DOI", value: first("DO")! });
    if (first("SN")) identifiers.push({ kind: "ISBN", value: first("SN")! });
    if (first("AN") && /^\d+$/.test(first("AN")!)) {
      identifiers.push({ kind: "PMID", value: first("AN")! });
    }
    const sp = first("SP");
    const ep = first("EP");
    const locations: NormalizedLocation[] = (tags.get("UR") ?? []).map((url) => ({
      url, kind: "LANDING" as const, license: null,
      isOpenAccess: false, source: "ris",
    }));
    const paper = emptyPaper({
      title,
      abstract: first("AB") ?? first("N2") ?? "",
      year: yearMatch ? Number(yearMatch[1]) : null,
      venue: first("JO") ?? first("JF") ?? first("T2"),
      publisher: first("PB"),
      volume: first("VL"),
      issue: first("IS"),
      pages: sp ? (ep ? `${sp}-${ep}` : sp) : null,
      type: RIS_TYPE_TO_PAPER[first("TY") ?? "GEN"] ?? "other",
      language: first("LA"),
      keywords: tags.get("KW") ?? [],
      sourceProvider: "ris",
      sourceUrl: first("UR"),
      authors: [...(tags.get("AU") ?? []), ...(tags.get("A1") ?? [])].map(
        (name) => ({ name, orcid: null }),
      ),
      identifiers: cleanIdentifiers(identifiers),
      locations,
    });
    paper.oaStatus = classifyAccess({ locations });
    records.push(paper);
  }
  return { records, errors };
}

export function paperToRis(paper: NormalizedPaper): string {
  const lines: string[] = [`TY  - ${PAPER_TYPE_TO_RIS[paper.type]}`];
  const add = (tag: string, value: string | null | undefined) => {
    if (value) lines.push(`${tag}  - ${value.replace(/\s+/g, " ").trim()}`);
  };
  add("TI", paper.title);
  for (const a of paper.authors) {
    const { family, given } = splitName(a.name);
    add("AU", given ? `${family}, ${given}` : family);
  }
  add("PY", paper.year ? String(paper.year) : null);
  add("JO", paper.venue);
  add("VL", paper.volume);
  add("IS", paper.issue);
  if (paper.pages) {
    const [sp, ep] = paper.pages.split("-");
    add("SP", sp);
    add("EP", ep);
  }
  add("PB", paper.publisher);
  add("DO", identifierOf(paper, "DOI"));
  add("SN", identifierOf(paper, "ISBN"));
  add("UR", paper.sourceUrl);
  add("AB", paper.abstract || null);
  for (const kw of paper.keywords) add("KW", kw);
  add("LA", paper.language);
  lines.push("ER  - ");
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// CSL-JSON export
// ---------------------------------------------------------------------------

const PAPER_TYPE_TO_CSL: Record<PaperType, string> = {
  "journal-article": "article-journal",
  "conference-paper": "paper-conference",
  preprint: "article",
  book: "book",
  "book-chapter": "chapter",
  review: "article-journal",
  dataset: "dataset",
  other: "article",
};

export function paperToCslJson(
  paper: NormalizedPaper,
  taken: Set<string> = new Set(),
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: citationKeyFor(paper, taken),
    type: PAPER_TYPE_TO_CSL[paper.type],
    title: paper.title,
  };
  if (paper.authors.length) {
    out.author = paper.authors.map((a) => {
      const { family, given } = splitName(a.name);
      return given ? { family, given } : { family };
    });
  }
  if (paper.year) out.issued = { "date-parts": [[paper.year]] };
  if (paper.venue) out["container-title"] = paper.venue;
  if (paper.publisher) out.publisher = paper.publisher;
  if (paper.volume) out.volume = paper.volume;
  if (paper.issue) out.issue = paper.issue;
  if (paper.pages) out.page = paper.pages;
  const doi = identifierOf(paper, "DOI");
  if (doi) out.DOI = doi;
  const isbn = identifierOf(paper, "ISBN");
  if (isbn) out.ISBN = isbn;
  if (paper.sourceUrl) out.URL = paper.sourceUrl;
  if (paper.abstract) out.abstract = paper.abstract;
  if (paper.language) out.language = paper.language;
  if (paper.keywords.length) out.keyword = paper.keywords.join(", ");
  return out;
}

// ---------------------------------------------------------------------------
// Citation formatters (missing fields omitted + reported, never invented)
// ---------------------------------------------------------------------------

export interface FormattedCitation {
  style: CitationStyle;
  formatted: string;
  citationKey: string;
  missingFields: string[];
}

function missingOf(paper: NormalizedPaper): string[] {
  const missing: string[] = [];
  if (paper.authors.length === 0) missing.push("authors");
  if (!paper.year) missing.push("year");
  if (!paper.venue && paper.type !== "preprint") missing.push("venue");
  if (!paper.volume && paper.type === "journal-article") missing.push("volume");
  if (!paper.pages && paper.type === "journal-article") missing.push("pages");
  if (!identifierOf(paper, "DOI") && !identifierOf(paper, "ARXIV")) {
    missing.push("doi-or-arxiv");
  }
  return missing;
}

function doiUrl(paper: NormalizedPaper): string | null {
  const doi = identifierOf(paper, "DOI");
  return doi ? `https://doi.org/${doi}` : null;
}

function arxivRef(paper: NormalizedPaper): string | null {
  const arxiv = identifierOf(paper, "ARXIV");
  return arxiv ? `arXiv:${arxiv}` : null;
}

function joinParts(parts: Array<string | null | undefined>, sep = " "): string {
  return parts.filter((p) => p && p.trim().length > 0).join(sep);
}

function apaAuthors(paper: NormalizedPaper): string {
  const names = paper.authors.map((a) => {
    const { family, given } = splitName(a.name);
    return given ? `${family}, ${initials(given)}` : family;
  });
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length <= 20) {
    return `${names.slice(0, -1).join(", ")}, & ${names[names.length - 1]}`;
  }
  return `${names.slice(0, 19).join(", ")}, … ${names[names.length - 1]}`;
}

function fullNameAuthors(paper: NormalizedPaper, lastFirst = true): string {
  const names = paper.authors.map((a, i) => {
    const { family, given } = splitName(a.name);
    if (!given) return family;
    return i === 0 && lastFirst ? `${family}, ${given}` : `${given} ${family}`;
  });
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]}, and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function venueVolumePages(paper: NormalizedPaper): string {
  let v = paper.venue ?? "";
  if (paper.volume) v = v ? `${v}, ${paper.volume}` : paper.volume;
  if (paper.issue) v += `(${paper.issue})`;
  if (paper.pages) v = v ? `${v}, ${paper.pages}` : paper.pages;
  return v;
}

export function formatCitation(
  paper: NormalizedPaper,
  style: CitationStyle,
  locator?: string | null,
): FormattedCitation {
  const year = paper.year ? String(paper.year) : "n.d.";
  const link = doiUrl(paper) ?? arxivRef(paper) ?? paper.sourceUrl;
  let formatted = "";
  switch (style) {
    case "apa": {
      formatted = joinParts([
        apaAuthors(paper) ? `${apaAuthors(paper)} (${year}).` : `(${year}).`,
        `${paper.title}.`,
        venueVolumePages(paper) ? `${venueVolumePages(paper)}.` : null,
        link,
      ]);
      break;
    }
    case "mla": {
      const authors =
        paper.authors.length > 2
          ? `${splitName(paper.authors[0].name).family}, ${splitName(paper.authors[0].name).given}, et al.`
          : fullNameAuthors(paper)
            ? `${fullNameAuthors(paper)}.`
            : "";
      const bits = [
        paper.venue ? `*${paper.venue}*` : null,
        paper.volume ? `vol. ${paper.volume}` : null,
        paper.issue ? `no. ${paper.issue}` : null,
        paper.year ? String(paper.year) : null,
        paper.pages ? `pp. ${paper.pages}` : null,
        link,
      ].filter(Boolean).join(", ");
      formatted = joinParts([authors, `"${paper.title}."`, bits ? `${bits}.` : null]);
      break;
    }
    case "chicago": {
      formatted = joinParts([
        fullNameAuthors(paper) ? `${fullNameAuthors(paper)}.` : null,
        `${year}.`,
        `"${paper.title}."`,
        venueVolumePages(paper) ? `${venueVolumePages(paper)}.` : null,
        link ? `${link}.` : null,
      ]);
      break;
    }
    case "ieee": {
      const authors = paper.authors
        .map((a) => {
          const { family, given } = splitName(a.name);
          return given ? `${initials(given)} ${family}` : family;
        })
        .join(", ");
      const bits = [
        paper.venue,
        paper.volume ? `vol. ${paper.volume}` : null,
        paper.issue ? `no. ${paper.issue}` : null,
        paper.pages ? `pp. ${paper.pages}` : null,
        paper.year ? String(paper.year) : null,
      ].filter(Boolean).join(", ");
      formatted = joinParts([
        authors ? `${authors},` : null,
        `"${paper.title},"`,
        bits ? `${bits}.` : null,
        identifierOf(paper, "DOI") ? `doi: ${identifierOf(paper, "DOI")}.` : arxivRef(paper),
      ]);
      break;
    }
    case "harvard": {
      const authors = paper.authors
        .map((a) => {
          const { family, given } = splitName(a.name);
          return given ? `${family}, ${initials(given).replace(/\s/g, "")}` : family;
        })
        .join(", ");
      const bits = [
        paper.venue,
        paper.volume ? `${paper.volume}${paper.issue ? `(${paper.issue})` : ""}` : null,
        paper.pages ? `pp. ${paper.pages}` : null,
      ].filter(Boolean).join(", ");
      formatted = joinParts([
        authors ? `${authors} (${year})` : `(${year})`,
        `'${paper.title}',`,
        bits ? `${bits}.` : null,
        identifierOf(paper, "DOI")
          ? `doi:${identifierOf(paper, "DOI")}.`
          : arxivRef(paper),
      ]);
      break;
    }
    case "vancouver": {
      const authors = paper.authors
        .slice(0, 6)
        .map((a) => {
          const { family, given } = splitName(a.name);
          const ini = given
            .split(/[\s-]+/)
            .filter(Boolean)
            .map((p) => p[0].toUpperCase())
            .join("");
          return ini ? `${family} ${ini}` : family;
        })
        .join(", ");
      const etal = paper.authors.length > 6 ? ", et al" : "";
      const bits = [
        paper.venue,
        paper.year ? String(paper.year) : null,
        paper.volume
          ? `${paper.volume}${paper.issue ? `(${paper.issue})` : ""}${paper.pages ? `:${paper.pages}` : ""}`
          : paper.pages,
      ].filter(Boolean).join(". ");
      formatted = joinParts([
        authors ? `${authors}${etal}.` : null,
        `${paper.title}.`,
        bits ? `${bits}.` : null,
        identifierOf(paper, "DOI") ? `doi: ${identifierOf(paper, "DOI")}` : arxivRef(paper),
      ]);
      break;
    }
  }
  if (locator) formatted = `${formatted} (${locator})`;
  return {
    style,
    formatted: formatted.replace(/\s+/g, " ").trim(),
    citationKey: citationKeyFor(paper),
    missingFields: missingOf(paper),
  };
}

// ---------------------------------------------------------------------------
// Attention calculator (P13 frontend tool; backend pure fn + tests).
// softmax(QK^T / sqrt(d_k)) V with shape/finiteness validation.
// ---------------------------------------------------------------------------

export interface AttentionResult {
  weights: number[][];
  output: number[][];
  scale: number;
}

function assertMatrix(m: number[][], name: string): { rows: number; cols: number } {
  if (!Array.isArray(m) || m.length === 0 || m.length > 512) {
    throw new Error(`${name} must be a non-empty matrix with at most 512 rows.`);
  }
  const cols = m[0]?.length ?? 0;
  if (cols === 0 || cols > 512) {
    throw new Error(`${name} must have between 1 and 512 columns.`);
  }
  for (const row of m) {
    if (!Array.isArray(row) || row.length !== cols) {
      throw new Error(`${name} must be rectangular.`);
    }
    for (const v of row) {
      if (typeof v !== "number" || !Number.isFinite(v)) {
        throw new Error(`${name} must contain only finite numbers.`);
      }
    }
  }
  return { rows: m.length, cols };
}

export function scaledDotProductAttention(
  q: number[][],
  k: number[][],
  v: number[][],
  mask?: boolean[][],
): AttentionResult {
  const qd = assertMatrix(q, "Q");
  const kd = assertMatrix(k, "K");
  const vd = assertMatrix(v, "V");
  if (qd.cols !== kd.cols) {
    throw new Error(`Q and K must share d_k (got ${qd.cols} and ${kd.cols}).`);
  }
  if (kd.rows !== vd.rows) {
    throw new Error(`K and V must share sequence length (got ${kd.rows} and ${vd.rows}).`);
  }
  if (mask !== undefined) {
    if (mask.length !== qd.rows || mask.some((r) => r.length !== kd.rows)) {
      throw new Error("Mask must be Q.rows x K.rows.");
    }
  }
  const scale = 1 / Math.sqrt(qd.cols);
  const weights: number[][] = [];
  const output: number[][] = [];
  for (let i = 0; i < qd.rows; i++) {
    const scores = k.map((kRow, j) => {
      if (mask?.[i]?.[j]) return Number.NEGATIVE_INFINITY;
      let dot = 0;
      for (let d = 0; d < qd.cols; d++) dot += q[i][d] * kRow[d];
      return dot * scale;
    });
    const max = Math.max(...scores);
    if (!Number.isFinite(max)) {
      throw new Error("Every position is masked for a query row; attention is undefined.");
    }
    const exps = scores.map((s) => (s === Number.NEGATIVE_INFINITY ? 0 : Math.exp(s - max)));
    const sum = exps.reduce((a, b) => a + b, 0);
    const row = exps.map((e) => e / sum);
    weights.push(row);
    const out = new Array<number>(vd.cols).fill(0);
    row.forEach((w, j) => {
      for (let d = 0; d < vd.cols; d++) out[d] += w * v[j][d];
    });
    output.push(out);
  }
  return { weights, output, scale };
}

// ---------------------------------------------------------------------------
// Misc pure helpers
// ---------------------------------------------------------------------------

/** Strip JATS/XML tags from Crossref abstracts; collapse whitespace. */
export function stripMarkup(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Reconstruct an abstract from OpenAlex's inverted index. */
export function abstractFromInvertedIndex(
  index: Record<string, number[]> | null | undefined,
): string {
  if (!index) return "";
  const words: Array<[number, string]> = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const pos of positions) words.push([pos, word]);
  }
  return words
    .sort((a, b) => a[0] - b[0])
    .map(([, w]) => w)
    .join(" ")
    .trim();
}

export function slugifyTopic(name: string): string {
  const slug = normalizeAuthorName(name).replace(/\s+/g, "-").slice(0, 80);
  return slug.length >= 2 ? slug : "topic";
}

export const MAX_BULK_IMPORT = 100;
export const MAX_IMPORT_TEXT_BYTES = 1_000_000;
