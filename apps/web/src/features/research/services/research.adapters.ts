// Adapters: /api/v1/research DTOs -> view models. Defensive by design
// (backend lands in parallel): tolerates {item} / {items,meta} / bare
// envelopes, {paper}/{papers} style wrappers, and camel/snake variants.
// A field rename degrades to an honest empty state, never a crash and
// never sample data.
export type Raw = Record<string, unknown>;

export const asRecord = (v: unknown): Raw =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {};
const pick = (r: Raw, ...keys: string[]): unknown => {
  for (const k of keys) if (r[k] !== undefined && r[k] !== null) return r[k];
  return undefined;
};
export const str = (r: Raw, ...keys: string[]): string => {
  const v = pick(r, ...keys);
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
};
export const num = (r: Raw, ...keys: string[]): number | null => {
  const v = pick(r, ...keys);
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
export const bool = (r: Raw, ...keys: string[]): boolean => pick(r, ...keys) === true;
export const strArr = (r: Raw, ...keys: string[]): string[] => {
  const v = pick(r, ...keys);
  if (!Array.isArray(v)) return typeof v === "string" && v ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];
  return v.map((x) =>
    typeof x === "string" ? x : str(asRecord(x), "name", "label", "title", "slug"),
  ).filter(Boolean);
};

export function unwrapItem(data: unknown, ...wrapperKeys: string[]): Raw {
  const r = asRecord(data);
  for (const k of ["item", "data", ...wrapperKeys]) {
    if (r[k] && typeof r[k] === "object" && !Array.isArray(r[k])) return asRecord(r[k]);
  }
  return r;
}
export interface PageMeta { page: number; limit: number; total: number; totalPages: number }
export function unwrapItems(data: unknown, ...wrapperKeys: string[]): { items: Raw[]; meta: PageMeta } {
  if (Array.isArray(data)) {
    return { items: data.map(asRecord), meta: { page: 1, limit: data.length, total: data.length, totalPages: 1 } };
  }
  const r = asRecord(data);
  let list: unknown[] = [];
  for (const k of ["items", "data", "results", ...wrapperKeys]) {
    if (Array.isArray(r[k])) { list = r[k] as unknown[]; break; }
  }
  const meta = asRecord(pick(r, "meta", "pagination"));
  const total = num(meta, "total", "totalCount", "count") ?? num(r, "total", "totalCount") ?? list.length;
  const limit = num(meta, "limit", "pageSize", "perPage") ?? (list.length || 20);
  const offset = num(meta, "offset") ?? 0;
  const page = num(meta, "page", "currentPage") ?? Math.floor(offset / Math.max(1, limit)) + 1;
  const totalPages = num(meta, "totalPages", "pages") ?? Math.max(1, Math.ceil(total / Math.max(1, limit)));
  return { items: list.map(asRecord), meta: { page, limit, total, totalPages } };
}

// ---------- view models ----------
export interface LibraryState {
  status: string; favorite: boolean; tags: string[]; archived: boolean;
  /** null when the backend only stores lastPage (no percent). */
  progress: number | null; lastPage: number | null; queuePriority: number | null;
}
export interface PaperView {
  id: string; title: string; authors: string[]; year: number | null;
  venue: string; type: string; abstract: string;
  doi: string; arxivId: string; url: string; externalUrl: string;
  oaStatus: string; license: string; provider: string; provenance: string;
  topics: string[]; citedBy: number | null; createdAt: string;
  documentId: string | null; hasPdf: boolean; isDemo: boolean;
  /** NormalizedPaper payload for not-yet-persisted discover/preview rows. */
  normalized: Raw | null; existingPaperId: string | null;
  library: LibraryState | null;
  duplicateOf: string | null; duplicate: boolean;
}
export interface CollectionView {
  id: string; name: string; description: string; visibility: string;
  itemCount: number | null; paperIds: string[];
}
export interface ProviderView { id: string; name: string; available: boolean; note: string }
export interface TopicView { id: string; name: string; count: number | null }
export type AnnotationColor = "yellow" | "blue" | "green" | "purple" | "red";
export const ANNOTATION_COLORS: { id: AnnotationColor; label: string; swatch: string; highlight: string }[] = [
  { id: "yellow", label: "Important", swatch: "#EAB308", highlight: "rgba(250,204,21,0.45)" },
  { id: "blue", label: "Definition", swatch: "#3B82F6", highlight: "rgba(59,130,246,0.35)" },
  { id: "green", label: "Methodology", swatch: "#22C55E", highlight: "rgba(34,197,94,0.35)" },
  { id: "purple", label: "Finding", swatch: "#A855F7", highlight: "rgba(168,85,247,0.35)" },
  { id: "red", label: "Question", swatch: "#EF4444", highlight: "rgba(239,68,68,0.35)" },
];
export const colorOf = (c: string) =>
  ANNOTATION_COLORS.find((x) => x.id === c) ?? ANNOTATION_COLORS[0];

export interface AnnotationView {
  id: string; page: number; color: AnnotationColor; quote: string; note: string;
  rects: { x: number; y: number; width: number; height: number }[];
  createdAt: string;
}
export interface NotebookView { content: string; revision: number | string | null; updatedAt: string }
export interface DiscussionRef { id: string; title: string; href: string; replyCount: number | null }

const STATUS_IN: Record<string, string> = {
  TO_READ: "unread", READING: "reading", COMPLETED: "completed", ARCHIVED: "archived",
};
function toLibrary(r: Raw): LibraryState | null {
  const lib = asRecord(pick(r, "library", "libraryEntry", "myLibrary", "userPaper"));
  const wrapped = Boolean(asRecord(pick(r, "paper")).id);
  const src = Object.keys(lib).length ? lib : r;
  // Bare paper.status is the catalogue status (paperDto), not library
  // state — only a library wrapper / explicit fields count.
  const has = Object.keys(lib).length > 0 || wrapped
    || ["favorite", "isFavorite", "progress", "readingStatus", "inLibrary"]
      .some((k) => src[k] !== undefined);
  if (!has) return null;
  if (src.inLibrary === false) return null;
  const rawStatus = str(src, "readingStatus", "status") || "unread";
  return {
    status: STATUS_IN[rawStatus] ?? rawStatus.toLowerCase(),
    favorite: bool(src, "favorite", "isFavorite"),
    tags: strArr(src, "tags"),
    archived: bool(src, "archived", "isArchived"),
    progress: (() => {
      const pct = num(src, "progress", "progressPercent");
      if (pct !== null) return Math.min(100, Math.max(0, pct));
      const st = STATUS_IN[str(src, "readingStatus", "status")] ?? str(src, "status").toLowerCase();
      return st === "completed" ? 100 : null;
    })(),
    lastPage: num(src, "lastPage", "last_page", "currentPage"),
    queuePriority: num(src, "queuePriority", "queue_priority", "priority"),
  };
}

export function toPaper(raw: Raw): PaperView {
  // Library/discover rows wrap the paper: { paper: {...}, status, ... }.
  // Paper detail: { item: paperDto, workspace: { library, documents } }
  // is merged by usePaper before calling this.
  const wrapped = asRecord(pick(raw, "paper"));
  const workspace = asRecord(pick(raw, "workspace"));
  const r = Object.keys(wrapped).length ? { ...wrapped } : raw;
  const normalized = Array.isArray(r.locations) && !r.id ? r : null;
  const ids = asRecord(pick(r, "externalIds"));
  // Backend paperDto: identifiers [{kind: DOI|ARXIV|..., value}],
  // accessLocations [{url, kind: LANDING|PDF, license, isOpenAccess}].
  const idList = Array.isArray(r.identifiers) ? r.identifiers.map(asRecord) : [];
  const idOf = (kind: string) =>
    str(idList.find((i) => str(i, "kind") === kind) ?? {}, "value");
  const locations = (Array.isArray(r.accessLocations) ? r.accessLocations
    : Array.isArray(r.locations) ? r.locations : []).map(asRecord);
  const pdfLocation = locations.find((l) => str(l, "kind") === "PDF");
  const landing = locations.find((l) => str(l, "kind") === "LANDING") ?? locations[0];
  const doc = asRecord(pick(r, "document", "pdf", "file"));
  const docList = (Array.isArray(r.documents) ? r.documents
    : Array.isArray(workspace.documents) ? workspace.documents : []).map(asRecord);
  const documentId =
    str(r, "documentId", "document_id", "pdfDocumentId") ||
    str(doc, "id", "documentId") ||
    str(docList[0] ?? {}, "id", "documentId") || null;
  const oa = asRecord(pick(r, "openAccess", "oa"));
  return {
    id: str(r, "id", "_id") || str(raw, "existingPaperId"),
    title: str(r, "title") || "Untitled paper",
    authors: strArr(r, "authors", "authorNames"),
    year: num(r, "year", "publishedYear", "publicationYear"),
    venue: str(r, "venue", "journal", "conference", "publisher", "source"),
    type: str(r, "type", "paperType", "kind"),
    abstract: str(r, "abstract", "summary", "description"),
    doi: str(r, "doi") || str(ids, "doi", "DOI") || idOf("DOI"),
    arxivId: str(r, "arxivId", "arxiv_id", "arXivId") || str(ids, "arxiv", "arXiv") || idOf("ARXIV"),
    url: str(r, "url", "landingUrl", "canonicalUrl", "sourceUrl")
      || str(landing ?? {}, "url"),
    externalUrl: str(r, "externalUrl", "oaUrl", "openAccessUrl", "pdfUrl", "fullTextUrl")
      || str(oa, "url", "pdfUrl")
      || str(pdfLocation ?? {}, "url") || str(landing ?? {}, "url")
      || str(r, "sourceUrl"),
    oaStatus: str(r, "oaStatus", "openAccessStatus", "accessStatus") || str(oa, "status"),
    license: str(r, "license", "licence") || str(oa, "license")
      || str(pdfLocation ?? {}, "license") || str(landing ?? {}, "license"),
    provider: str(r, "provider", "sourceProvider", "provenanceProvider"),
    provenance: str(r, "provenance", "importedVia", "sourceLabel"),
    topics: [...strArr(r, "topics", "fields", "subjects"), ...strArr(r, "keywords"), ...strArr(r, "tags")],
    citedBy: num(r, "citedBy", "citationCount", "citations"),
    createdAt: str(r, "createdAt", "addedAt", "importedAt"),
    documentId,
    hasPdf: Boolean(documentId) || bool(r, "hasPdf", "pdfAvailable", "hasDocument"),
    isDemo: bool(r, "isDemo", "demo"),
    library: toLibrary(
      Object.keys(workspace).length
        ? { library: workspace.library ?? undefined }
        : Object.keys(wrapped).length ? raw : r,
    ),
    duplicateOf: str(r, "duplicateOf", "duplicatePaperId")
      || str(raw, "existingPaperId")
      || str(asRecord(pick(raw, "duplicate")), "paperId") || null,
    duplicate: bool(r, "duplicate", "isDuplicate", "alreadyExists")
      || Boolean(asRecord(pick(raw, "duplicate")).paperId),
    normalized,
    existingPaperId: str(raw, "existingPaperId") || null,
  };
}
export const toPapers = (data: unknown, ...keys: string[]) => {
  const { items, meta } = unwrapItems(data, "papers", "library", "related", ...keys);
  // Discover/preview rows have no catalogue id yet — keep them (title key).
  return { papers: items.map(toPaper).filter((p) => p.id || p.normalized), meta };
};

export function toCollection(raw: Raw): CollectionView {
  const r = unwrapItem(raw, "collection");
  const items = pick(r, "items", "papers");
  return {
    id: str(r, "id", "collectionId"),
    name: str(r, "title", "name") || "Untitled collection",
    description: str(r, "description"),
    visibility: ({ PRIVATE: "personal", PUBLIC: "public" } as Record<string, string>)[
      str(r, "visibility")] ?? (str(r, "visibility").toLowerCase() || "personal"),
    itemCount: num(r, "itemCount", "paperCount", "count")
      ?? (Array.isArray(items) ? items.length : null),
    paperIds: Array.isArray(items)
      ? items.map((x) => typeof x === "string" ? x : str(asRecord(x), "paperId", "id")).filter(Boolean)
      : strArr(r, "paperIds"),
  };
}
export const toCollections = (data: unknown): CollectionView[] =>
  unwrapItems(data, "collections").items.map(toCollection).filter((c) => c.id);

export function toProviders(data: unknown): ProviderView[] {
  return unwrapItems(data, "providers").items.map((r) => ({
    id: str(r, "provider", "id", "slug", "key", "name"),
    name: str(r, "name", "label", "provider", "id"),
    available: r.available !== false && r.enabled !== false
      && r.configured !== false && str(r, "status") !== "unavailable"
      && str(r, "mode") !== "unavailable",
    note: str(r, "note", "description", "message", "reason", "attribution"),
  })).filter((p) => p.id);
}
export function toTopics(data: unknown): TopicView[] {
  return unwrapItems(data, "topics").items.map((r) => ({
    // Catalogue topic filter matches by slug.
    id: str(r, "slug", "id", "name"),
    name: str(r, "name", "label", "slug"),
    count: num(r, "paperCount", "count", "total"),
  })).filter((t) => t.id && t.name);
}
export function toAnnotation(raw: Raw): AnnotationView {
  const r = unwrapItem(raw, "annotation");
  const rectsRaw = pick(r, "rects", "bounds", "highlights");
  const rects = Array.isArray(rectsRaw) ? rectsRaw.map((x) => {
    const b = asRecord(x);
    return {
      x: num(b, "x", "left") ?? 0, y: num(b, "y", "top") ?? 0,
      width: num(b, "width", "w") ?? 0, height: num(b, "height", "h") ?? 0,
    };
  }).filter((b) => b.width > 0 && b.height > 0) : [];
  const color = str(r, "color") as AnnotationColor;
  return {
    id: str(r, "id", "annotationId"),
    page: Math.max(1, num(r, "page", "pageNumber") ?? 1),
    color: ANNOTATION_COLORS.some((c) => c.id === color) ? color : "yellow",
    quote: str(r, "quote", "selectedText", "text", "excerpt"),
    note: str(r, "note", "comment", "body"),
    rects,
    createdAt: str(r, "createdAt"),
  };
}
export const toAnnotations = (data: unknown): AnnotationView[] =>
  unwrapItems(data, "annotations").items.map(toAnnotation).filter((a) => a.id);

export function toNotebook(data: unknown): NotebookView {
  const r = unwrapItem(data, "notebook", "note");
  const rev = pick(r, "revision", "version", "etag");
  return {
    // Backend: { markdown, content: { markdown }, revision }
    content: str(r, "markdown", "body", "text")
      || str(asRecord(pick(r, "content")), "markdown"),
    revision: typeof rev === "number" || typeof rev === "string" ? rev : null,
    updatedAt: str(r, "updatedAt", "savedAt"),
  };
}
export function toDiscussions(data: unknown): DiscussionRef[] {
  return unwrapItems(data, "discussions", "threads").items.map((r) => {
    const t = asRecord(pick(r, "thread", "discussion"));
    const src = Object.keys(t).length ? t : r;
    const id = str(src, "id", "threadId", "slug");
    return {
      id,
      title: str(src, "title") || "Discussion",
      href: str(src, "href", "url") || (id ? `/community/${id}` : "/community"),
      replyCount: num(src, "replyCount", "answerCount", "commentCount"),
    };
  }).filter((d) => d.id);
}
/** Citation/bibliography payload -> plain text (JSON or text envelope). */
export function toCitationText(data: unknown): string {
  if (typeof data === "string") return data;
  const r = asRecord(data);
  const direct = str(r, "text", "citation", "bibliography", "formatted", "content", "bibtex");
  if (direct) return direct;
  const item = unwrapItem(data, "citation");
  const inner = str(item, "text", "citation", "formatted", "content", "bibtex");
  if (inner) return inner;
  const { items } = unwrapItems(data, "citations", "entries");
  return items.map((x) => str(x, "text", "citation", "formatted", "bibtex")).filter(Boolean).join("\n\n");
}
export interface ImportPreview {
  papers: PaperView[]; duplicate: boolean; message: string;
  confirmPayload: Record<string, unknown>; needsConfirm: boolean;
}
export function toImportPreview(data: unknown, fallback: Record<string, unknown>): ImportPreview {
  const r = asRecord(data);
  const { papers } = toPapers(data, "preview", "candidates", "entries");
  const itemRaw = asRecord(pick(r, "item"));
  const single = papers.length ? papers : (() => {
    const p = toPaper(Object.keys(itemRaw).length ? { paper: itemRaw, duplicate: r.duplicate } : unwrapItem(data, "paper", "preview"));
    return p.id || p.normalized || p.title !== "Untitled paper" ? [p] : [];
  })();
  const dup = asRecord(pick(r, "duplicate"));
  const errors = Array.isArray(r.errors) ? r.errors.map(asRecord) : [];
  return {
    papers: single,
    duplicate: Boolean(dup.paperId) || single.some((p) => p.duplicate || p.duplicateOf),
    message: str(r, "message", "notice", "warning")
      || (errors.length ? `${errors.length} record(s) could not be parsed.` : ""),
    needsConfirm: r.persisted !== true && r.needsConfirm !== false && !bool(r, "imported"),
    // Backend confirm: { paper: NormalizedPaper, reusePaperId? }.
    // Bulk preview confirms by re-posting { text, mode: "commit" } —
    // the fallback carries that marker through.
    confirmPayload: fallback.__bulk
      ? { ...fallback }
      : {
          paper: Object.keys(itemRaw).length ? itemRaw : single[0]?.normalized ?? {},
          ...(dup.paperId ? { reusePaperId: dup.paperId } : {}),
          addToLibrary: true,
        },
  };
}
/** Analytics: keep the raw record; the UI renders known keys + activity. */
export function toAnalytics(data: unknown): Raw {
  return unwrapItem(data, "analytics", "stats");
}
export function analyticsActivity(a: Raw): { label: string; at: string }[] {
  const list = pick(a, "activity", "recentActivity", "events", "history");
  // Backend analytics activity is a { type: count } record.
  if (list && typeof list === "object" && !Array.isArray(list)) {
    return Object.entries(list as Raw)
      .filter(([, v]) => typeof v === "number" && v > 0)
      .map(([k, v]) => ({
        label: `${k.replace(/^research_/, "").replace(/_/g, " ")}: ${v}`,
        at: "",
      }));
  }
  if (!Array.isArray(list)) return [];
  return list.map((x) => {
    const r = asRecord(x);
    return {
      label: str(r, "label", "title", "action", "type", "description"),
      at: str(r, "at", "createdAt", "timestamp", "date"),
    };
  }).filter((x) => x.label);
}
