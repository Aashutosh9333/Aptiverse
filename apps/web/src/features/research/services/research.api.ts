// B13 Research API client — typed against the /api/v1/research contract.
// Backend DTOs land in parallel (modules/research/routes.ts); responses are
// therefore returned as unknown and normalized by research.adapters.ts,
// which tolerates {item} / {items,meta} / bare envelopes and camel/snake
// field variants. Reconcile adapter field names when routes.ts lands.
// No sample/mock fallback anywhere: guests read public metadata only,
// participation/private endpoints surface 401 as a sign-in prompt.
import { api, ApiError } from "@/lib/api";

export const RESEARCH_BASE = "/api/v1/research";
const enc = encodeURIComponent;
const send = (method: string, path: string, body?: unknown) =>
  api<unknown>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export interface PaperListParams {
  q?: string; provider?: string; topic?: string; tag?: string;
  yearFrom?: number; yearTo?: number; sort?: string;
  page?: number; limit?: number; status?: string; favorite?: boolean;
}
function qs(p: Record<string, string | number | boolean | undefined>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) {
    if (v !== undefined && v !== "") params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

/** Raw fetch for non-JSON payloads (PDF bytes, citation text, uploads). */
async function raw(path: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(path, { ...init, credentials: "include" });
  } catch {
    throw new ApiError({
      code: "NETWORK_ERROR", status: 0,
      message: "Could not reach the server. Check your connection and retry.",
    });
  }
  if (!res.ok) {
    const data: unknown = await res.clone().json().catch(() => ({}));
    const body = (data ?? {}) as { error?: unknown; code?: unknown; message?: unknown };
    throw new ApiError({
      code: typeof body.error === "string" ? body.error
        : typeof body.code === "string" ? body.code : `HTTP_${res.status}`,
      status: res.status,
      message: typeof body.message === "string" ? body.message : `Request failed (${res.status}).`,
      details: data,
    });
  }
  return res;
}

/** Citation/bibliography may be JSON ({text}) or plain text — accept both. */
async function textOrJson(path: string, init?: RequestInit): Promise<unknown> {
  const res = await raw(path, init);
  const type = res.headers.get("content-type") ?? "";
  if (type.includes("application/json")) return res.json().catch(() => ({}));
  return { text: await res.text() };
}

export type ImportMethodInput = "doi" | "arxiv" | "url" | "manual";
export interface ImportPreviewInput {
  method: ImportMethodInput;
  value?: string;
  manual?: Record<string, unknown>;
}
export interface LibraryPatch {
  status?: string; favorite?: boolean; tags?: string[];
  archived?: boolean; queuePriority?: number | null;
  progress?: number; lastPage?: number;
}
export interface AnnotationInput {
  page: number; color: string; quote?: string; note?: string;
  rects?: { x: number; y: number; width: number; height: number }[];
}

const STATUS_OUT: Record<string, string> = {
  unread: "TO_READ", reading: "READING", completed: "COMPLETED", archived: "ARCHIVED",
};
// Backend libraryPatchSchema is .strict(): only these fields may be sent.
const mapPatch = (patch?: LibraryPatch): Record<string, unknown> | undefined => {
  if (!patch) return undefined;
  const out: Record<string, unknown> = {};
  if (patch.status) out.status = STATUS_OUT[patch.status] ?? patch.status;
  if (patch.favorite !== undefined) out.favorite = patch.favorite;
  if (patch.tags) out.tags = patch.tags;
  if (patch.lastPage !== undefined) out.lastPage = patch.lastPage;
  return out;
};
const SORT_OUT: Record<string, string> = {
  recent: "newest", "year-desc": "newest", "year-asc": "oldest",
  title: "title", citations: "citations", relevance: "relevance",
  newest: "newest", oldest: "oldest",
};
const pageParams = (p: PaperListParams) => ({
  limit: p.limit ?? 20,
  offset: ((p.page ?? 1) - 1) * (p.limit ?? 20),
});
const styleOut = (style: string) => style.toLowerCase();

export const researchApi = {
  // Catalogue / discovery (public metadata for guests)
  papers: (p: PaperListParams = {}) =>
    api<unknown>(`${RESEARCH_BASE}/papers${qs({
      q: p.q, topic: p.topic, yearFrom: p.yearFrom, yearTo: p.yearTo,
      sort: p.sort ? SORT_OUT[p.sort] : undefined, ...pageParams(p),
    })}`),
  paper: (id: string) => api<unknown>(`${RESEARCH_BASE}/papers/${enc(id)}`),
  // Backend: auth required, q required (min 2), single provider.
  discover: (p: PaperListParams = {}) =>
    api<unknown>(`${RESEARCH_BASE}/discover${qs({
      provider: p.provider || undefined, q: p.q,
      yearFrom: p.yearFrom, yearTo: p.yearTo,
      limit: Math.min(25, p.limit ?? 20),
    })}`),
  providers: () => api<unknown>(`${RESEARCH_BASE}/providers`),
  topics: () => api<unknown>(`${RESEARCH_BASE}/topics`),
  related: (id: string) => api<unknown>(`${RESEARCH_BASE}/papers/${enc(id)}/related`),

  // Import: preview -> confirm (dedupe notice rides on the preview)
  // Backend preview schema is .strict() with exactly one source key.
  importPreview: (input: ImportPreviewInput) => {
    const m = (input.manual ?? {}) as Record<string, unknown>;
    const body = input.method === "doi" ? { doi: input.value }
      : input.method === "arxiv" ? { arxivId: input.value }
      : input.method === "url" ? { url: input.value }
      : {
          manual: {
            title: m.title, abstract: m.abstract ?? "",
            year: m.year ?? null, venue: m.venue ?? null,
            authors: (Array.isArray(m.authors) ? m.authors : []).map(
              (a) => (typeof a === "string" ? { name: a } : a),
            ),
          },
        };
    return send("POST", `${RESEARCH_BASE}/import/preview`, body);
  },
  importConfirm: (payload: Record<string, unknown>) =>
    payload.__bulk === "bibtex" || payload.__bulk === "ris"
      ? send("POST", `${RESEARCH_BASE}/import/${payload.__bulk}`,
          { text: payload.text, mode: "commit", addToLibrary: true })
      : send("POST", `${RESEARCH_BASE}/import/confirm`, payload),
  importBibtex: (content: string) =>
    send("POST", `${RESEARCH_BASE}/import/bibtex`, { text: content, mode: "preview" }),
  importRis: (content: string) =>
    send("POST", `${RESEARCH_BASE}/import/ris`, { text: content, mode: "preview" }),

  // Personal library (authenticated; never sample data)
  library: (p: PaperListParams = {}) =>
    api<unknown>(`${RESEARCH_BASE}/library${qs({
      q: p.q, tag: p.tag, favorite: p.favorite,
      status: p.status ? STATUS_OUT[p.status] ?? p.status : undefined,
      ...pageParams(p),
    })}`),
  addToLibrary: (paperId: string, patch?: LibraryPatch) =>
    send("POST", `${RESEARCH_BASE}/library`, { paperId, ...mapPatch(patch) }),
  removeFromLibrary: (paperId: string) =>
    send("DELETE", `${RESEARCH_BASE}/library/${enc(paperId)}`),
  patchLibrary: (paperId: string, patch: LibraryPatch) =>
    send("PATCH", `${RESEARCH_BASE}/library/${enc(paperId)}`, mapPatch(patch)),
  // Backend stores lastPage (no percent); COMPLETED flips status.
  saveProgress: (paperId: string, progress: number, lastPage?: number) =>
    send("PATCH", `${RESEARCH_BASE}/library/${enc(paperId)}/progress`, {
      ...(lastPage !== undefined ? { lastPage } : {}),
      ...(progress >= 100 ? { status: "COMPLETED" } : {}),
      opened: true,
    }),

  // Collections
  collections: () => api<unknown>(`${RESEARCH_BASE}/collections?limit=100`),
  // Backend: { title, description, visibility: PRIVATE|PUBLIC } (.strict)
  createCollection: (input: { name: string; description?: string; visibility?: string }) =>
    send("POST", `${RESEARCH_BASE}/collections`, {
      title: input.name, description: input.description ?? "",
      visibility: input.visibility && input.visibility !== "personal" ? "PUBLIC" : "PRIVATE",
    }),
  updateCollection: (id: string, input: { name?: string; description?: string; visibility?: string }) =>
    send("PATCH", `${RESEARCH_BASE}/collections/${enc(id)}`, {
      ...(input.name ? { title: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.visibility
        ? { visibility: input.visibility === "personal" ? "PRIVATE" : "PUBLIC" } : {}),
    }),
  deleteCollection: (id: string) =>
    send("DELETE", `${RESEARCH_BASE}/collections/${enc(id)}`),
  // No GET items endpoint: GET collection embeds items[].paper.
  collectionItems: (id: string) =>
    api<unknown>(`${RESEARCH_BASE}/collections/${enc(id)}`),
  addCollectionItem: (id: string, paperId: string) =>
    send("POST", `${RESEARCH_BASE}/collections/${enc(id)}/items`, { paperId }),
  removeCollectionItem: (id: string, paperId: string) =>
    send("DELETE", `${RESEARCH_BASE}/collections/${enc(id)}/items/${enc(paperId)}`),

  // Documents (real PDF upload/download; metadata-only papers have none)
  // Backend expects raw PDF bytes + x-file-name (signature checked).
  uploadDocument: async (paperId: string, file: File): Promise<unknown> => {
    const res = await raw(`${RESEARCH_BASE}/papers/${enc(paperId)}/documents`, {
      method: "POST",
      headers: { "Content-Type": "application/pdf", "x-file-name": file.name },
      body: file,
    });
    return res.json().catch(() => ({}));
  },
  downloadDocument: async (documentId: string): Promise<ArrayBuffer> => {
    const res = await raw(`${RESEARCH_BASE}/documents/${enc(documentId)}/download`);
    return res.arrayBuffer();
  },

  // Private annotations + notebook (authenticated only, never public)
  annotations: (paperId: string) =>
    api<unknown>(`${RESEARCH_BASE}/papers/${enc(paperId)}/annotations?limit=100`),
  // Backend annotation schema (.strict): selectedText/comment/kind.
  createAnnotation: (paperId: string, input: AnnotationInput) =>
    send("POST", `${RESEARCH_BASE}/papers/${enc(paperId)}/annotations`, {
      page: input.page, kind: "HIGHLIGHT", color: input.color,
      selectedText: input.quote ?? "", comment: input.note ?? "",
      rects: input.rects ?? [],
      textQuote: input.quote ? { exact: input.quote.slice(0, 2000) } : null,
    }),
  updateAnnotation: (_paperId: string, id: string, input: Partial<AnnotationInput>) =>
    send("PATCH", `${RESEARCH_BASE}/annotations/${enc(id)}`, {
      ...(input.page !== undefined ? { page: input.page } : {}),
      ...(input.color ? { color: input.color } : {}),
      ...(input.quote !== undefined ? { selectedText: input.quote } : {}),
      ...(input.note !== undefined ? { comment: input.note } : {}),
      ...(input.rects ? { rects: input.rects } : {}),
    }),
  deleteAnnotation: (_paperId: string, id: string) =>
    send("DELETE", `${RESEARCH_BASE}/annotations/${enc(id)}`),
  notebook: (paperId: string) =>
    api<unknown>(`${RESEARCH_BASE}/papers/${enc(paperId)}/notebook`),
  // Backend PUT (.strict): { markdown, revision: number } — revision 0 = new.
  saveNotebook: (paperId: string, content: string, revision?: number | string | null) =>
    send("PUT", `${RESEARCH_BASE}/papers/${enc(paperId)}/notebook`,
      { markdown: content, revision: typeof revision === "number" ? revision : 0 }),

  // Citations / bibliography
  // Citation styles are apa|mla|chicago|ieee|harvard|vancouver;
  // BibTeX is a bibliography *format*, not a style.
  citation: (paperId: string, style: string) =>
    styleOut(style) === "bibtex"
      ? researchApi.bibliography({ paperIds: [paperId], style })
      : textOrJson(`${RESEARCH_BASE}/papers/${enc(paperId)}/citation${qs({ style: styleOut(style) })}`),
  bibliography: (input: { paperIds?: string[]; collectionId?: string; style: string }) =>
    textOrJson(`${RESEARCH_BASE}/bibliography`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(input.collectionId ? { collectionId: input.collectionId } : { paperIds: input.paperIds ?? [] }),
        format: styleOut(input.style) === "bibtex" ? "bibtex" : "text",
        style: styleOut(input.style) === "bibtex" ? "apa" : styleOut(input.style),
      }),
    }),

  // Discussion link/create, save-as-resource, analytics, report
  discussions: (paperId: string) =>
    api<unknown>(`${RESEARCH_BASE}/papers/${enc(paperId)}/discussions`),
  createDiscussion: (paperId: string, input: { title: string; body: string }) =>
    send("POST", `${RESEARCH_BASE}/papers/${enc(paperId)}/discussion`, input),
  saveResource: (paperId: string) =>
    send("POST", `${RESEARCH_BASE}/papers/${enc(paperId)}/save-resource`, {}),
  analytics: () => api<unknown>(`${RESEARCH_BASE}/me/analytics`),
  reportPaper: (paperId: string, reason: string, description?: string) => {
    const allowed = ["spam", "harassment", "threat", "fraud", "impersonation",
      "privacy", "copyright", "inappropriate", "malicious", "educational", "security", "other"];
    const mapped = allowed.includes(reason) ? reason : "other";
    const details = mapped === reason ? (description ?? "")
      : `[${reason}] ${description ?? ""}`.trim();
    return send("POST", `${RESEARCH_BASE}/papers/${enc(paperId)}/report`,
      { reason: mapped, description: details });
  },
};
