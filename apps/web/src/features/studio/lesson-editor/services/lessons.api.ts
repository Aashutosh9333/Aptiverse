import { api } from "@/lib/api";
import type { ContentBlock } from "../types/contentBlock.types";
import type { LessonDocument, LessonResource, NavigatorModule, ReviewComment } from "../types/lesson.types";
import type { LessonVersion } from "../types/lessonVersion.types";

/** B09 real lesson-editor API + document adapter. The server document is
 *  authoritative; this maps it to/from the editor's view model. */
export const BASE = "/api/v1/curriculum";

interface ServerDocument {
  meta: { title: string; slug?: string; summary: string; difficulty: string; estimatedMinutes: number; tags: string[]; language: string };
  objectives: string[]; introduction: string;
  blocks: Record<string, unknown>[]; summary: string[]; skills: string[];
}
export interface DraftResponse {
  topic: { id: string; slug: string; title: string; editorialStatus: string; module: string };
  document: ServerDocument; revision: number; baseVersionNumber: number;
  publishedVersionId: string | null;
  versions: { id: string; versionNumber: number; status: string; notes: string; createdAt: string; authorId: string; document: ServerDocument }[];
  reviews: { id: string; status: string; submittedById: string; feedback: { id: string; authorId: string; blockId: string | null; text: string; resolved: boolean; createdAt: string }[] }[];
  resources: { id: string; title: string; type: string; url: string }[];
  catalog: { id: string; title: string; type: string; url: string }[];
  assets: { id: string; title: string; kind: string; sizeBytes: number; altText: string; visibility: string }[];
  navigator: NavigatorModule[];
}

const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);
export function fromServerDocument(doc: ServerDocument, topic: DraftResponse["topic"], publishedVersion: number): LessonDocument {
  return {
    meta: {
      title: doc.meta.title, code: topic.slug.toUpperCase(),
      status: topic.editorialStatus === "PUBLISHED" ? "Published" : cap(topic.editorialStatus.toLowerCase().replaceAll("_", " ")),
      version: `v${publishedVersion + 1}.0`, publishedVersion: publishedVersion ? `v${publishedVersion}.0` : "—",
      author: "Curriculum team", lessonType: "Interactive Coding Lesson",
      difficulty: cap(doc.meta.difficulty), duration: `${doc.meta.estimatedMinutes} minutes`,
      language: doc.meta.language, track: topic.module, slug: doc.meta.slug ?? topic.slug,
      tags: doc.meta.tags ?? [],
    },
    objectives: doc.objectives ?? [],
    requirements: [
      { label: "Read lesson content", required: true, done: false },
      { label: "Complete knowledge check", required: true, done: false },
      { label: "Complete coding exercise", required: true, done: false },
      { label: "Review linked resources", required: false, done: false },
    ],
    blocks: (doc.blocks ?? []) as unknown as ContentBlock[],
  };
}
export function toServerDocument(doc: LessonDocument): ServerDocument {
  const minutes = Number.parseInt(doc.meta.duration, 10) || 20;
  const blocks = doc.blocks.map((b) => {
    const out: Record<string, unknown> = { id: b.id, type: b.type };
    for (const key of ["title", "text", "code", "language", "items", "rows", "url", "caption", "variant", "options", "answer", "explanation", "source"] as const) {
      const v = (b as unknown as Record<string, unknown>)[key];
      if (v !== undefined) out[key] = v;
    }
    if (b.type === "paragraph" && out.text === undefined) out.text = "";
    if (b.type === "heading" && out.level === undefined) out.level = 2;
    if (b.type === "code" && out.copyable === undefined) out.copyable = true;
    if (b.type === "image") { out.url = out.url ?? ""; out.alt = (b as unknown as Record<string, unknown>).alt ?? b.caption ?? b.title ?? ""; }
    if (b.type === "video") out.url = out.url ?? "";
    if (b.type === "resource") out.url = out.url ?? "https://developer.mozilla.org";
    if (b.type === "quiz") { out.options = out.options ?? ["Option A", "Option B"]; out.answer = out.answer ?? 0; out.explanation = out.explanation ?? ""; }
    if (b.type === "exercise") { out.code = out.code ?? ""; out.language = out.language ?? "javascript"; }
    if (b.type === "summary") { out.title = out.title ?? "Summary"; out.items = out.items ?? []; }
    return out;
  });
  return {
    meta: {
      title: doc.meta.title, slug: doc.meta.slug, summary: doc.blocks.find((b) => b.type === "paragraph")?.text?.slice(0, 500) ?? doc.meta.title,
      difficulty: doc.meta.difficulty.toLowerCase().includes("advanced") ? "advanced"
        : doc.meta.difficulty.toLowerCase().includes("intermediate") ? "intermediate" : "beginner",
      estimatedMinutes: minutes, tags: doc.meta.tags ?? [], language: doc.meta.language || "en",
    },
    objectives: doc.objectives, introduction: "", blocks,
    summary: doc.blocks.find((b) => b.type === "summary")?.items ?? [], skills: doc.meta.tags ?? [],
  };
}

export const lessonsApi = {
  draft: (topicId: string, signal?: AbortSignal) =>
    api<{ item: DraftResponse }>(`${BASE}/topics/${encodeURIComponent(topicId)}/draft`, { signal }),
  saveDraft: (topicId: string, document: ServerDocument, revision: number) =>
    api<{ item: { revision: number; updatedAt: string } }>(
      `${BASE}/topics/${encodeURIComponent(topicId)}/draft`,
      { method: "PUT", body: JSON.stringify({ document, revision }) }),
  post: <T = unknown>(path: string, body: unknown = {}) =>
    api<T>(`${BASE}${path}`, { method: "POST", body: JSON.stringify(body) }),
};

export function mapVersions(data: DraftResponse): LessonVersion[] {
  return data.versions.map((v) => ({
    id: v.id, label: `v${v.versionNumber}.0`,
    status: v.status === "published" ? "Published" : v.status === "superseded" ? "Archived" : "Draft",
    author: "Curriculum team", createdAt: new Date(v.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
    summary: v.notes || "Lesson version snapshot.",
    blocks: (v.document?.blocks ?? []) as unknown as ContentBlock[],
  }));
}
export function mapComments(data: DraftResponse): ReviewComment[] {
  return data.reviews.flatMap((r) => r.feedback.map((f) => ({
    id: f.id, blockId: f.blockId ?? "", author: "Reviewer", role: "Content Reviewer",
    text: f.text, resolved: f.resolved,
    createdAt: new Date(f.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
  })));
}
export const mapResource = (r: { id: string; title: string; type: string; url: string }): LessonResource =>
  ({ id: r.id, title: r.title, kind: r.type, url: r.url });
