// B09 lesson content: one authoritative structured document, validated by
// discriminated Zod schemas on every write (draft autosave, version
// snapshot, import, generation import). No executable HTML/JS is accepted:
// script/iframe/event-handler/javascript: payloads are rejected, rich text
// (Tiptap JSON) is node-allowlisted and sanitized, code blocks are inert
// text (never executed by Express; execution is B16 isolated-runner scope).
import { z } from "zod";
import { isSafeExternalUrl, sanitizeNoteContent } from "../../shared/security.js";

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export const slugSchema = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be kebab-case");

const EXECUTABLE = /<\s*(script|iframe|object|embed|form)\b|\son\w+\s*=|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i;
export const safeText = (max: number) =>
  z
    .string()
    .max(max)
    .refine((v) => !EXECUTABLE.test(v), "executable markup is not allowed");
const safeUrl = z
  .string()
  .max(2048)
  .refine((v) => v === "" || isSafeExternalUrl(v) || v.startsWith("/api/v1/curriculum/assets/"), "unsafe URL");

const richText = z
  .unknown()
  .optional()
  .transform((v) => (v === undefined ? undefined : sanitizeNoteContent(v)));

const base = { id: z.string().min(1).max(80) };
export const blockSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("paragraph"), text: safeText(20000), richText }).strict(),
  z.object({ ...base, type: z.literal("heading"), title: safeText(300), level: z.number().int().min(2).max(4).default(2) }).strict(),
  z.object({ ...base, type: z.literal("list"), title: safeText(300).optional(), items: z.array(safeText(2000)).min(1).max(100), ordered: z.boolean().default(false) }).strict(),
  z.object({ ...base, type: z.literal("checklist"), title: safeText(300).optional(), items: z.array(z.object({ text: safeText(2000), done: z.boolean().default(false) }).strict()).min(1).max(100) }).strict(),
  z.object({ ...base, type: z.literal("quote"), text: safeText(5000), attribution: safeText(300).optional() }).strict(),
  z.object({ ...base, type: z.literal("callout"), variant: z.enum(["info", "tip", "warning", "mistake"]).default("info"), title: safeText(300), text: safeText(10000) }).strict(),
  z.object({ ...base, type: z.literal("table"), title: safeText(300).optional(), rows: z.array(z.array(safeText(2000)).min(1).max(12)).min(1).max(100) }).strict(),
  z.object({
    ...base, type: z.literal("code"), title: safeText(300).optional(),
    language: z.string().max(40).regex(/^[a-z0-9#+.-]+$/i).default("javascript"),
    code: z.string().max(50000), explanation: safeText(10000).optional(),
    expectedOutput: z.string().max(10000).optional(), copyable: z.boolean().default(true),
  }).strict(),
  z.object({ ...base, type: z.literal("image"), title: safeText(300).optional(), url: safeUrl.default(""), assetId: z.string().max(80).optional(), alt: safeText(500).default(""), caption: safeText(1000).optional() }).strict(),
  z.object({ ...base, type: z.literal("diagram"), title: safeText(300).optional(), source: z.string().max(20000), caption: safeText(1000).optional() }).strict(),
  z.object({ ...base, type: z.literal("video"), title: safeText(300).optional(), url: safeUrl.default(""), caption: safeText(1000).optional() }).strict(),
  z.object({ ...base, type: z.literal("resource"), title: safeText(300), text: safeText(5000).optional(), url: safeUrl, resourceId: z.string().max(80).optional() }).strict(),
  z.object({ ...base, type: z.literal("divider") }).strict(),
  z.object({
    ...base, type: z.literal("quiz"), title: safeText(300), text: safeText(5000),
    options: z.array(safeText(1000)).min(2).max(10), answer: z.number().int().min(0).max(9),
    explanation: safeText(5000).default(""), assessmentVersionId: z.string().max(80).optional(),
  }).strict(),
  z.object({
    ...base, type: z.literal("exercise"), title: safeText(300), text: safeText(10000),
    language: z.string().max(40).default("javascript"), code: z.string().max(50000).default(""),
    exerciseVersionId: z.string().max(80).optional(),
  }).strict(),
  z.object({ ...base, type: z.literal("objective"), items: z.array(safeText(1000)).min(1).max(30) }).strict(),
  z.object({ ...base, type: z.literal("summary"), title: safeText(300).default("Summary"), items: z.array(safeText(2000)).min(1).max(50) }).strict(),
  // Legacy P29 block kinds, kept so existing editor documents validate.
  z.object({ ...base, type: z.literal("terminal"), title: safeText(300).optional(), code: z.string().max(20000) }).strict(),
  z.object({ ...base, type: z.literal("file-tree"), title: safeText(300).optional(), code: z.string().max(20000) }).strict(),
]);
export type LessonBlock = z.infer<typeof blockSchema>;

export const lessonDocumentSchema = z
  .object({
    meta: z
      .object({
        title: safeText(300).min(1),
        slug: slugSchema.optional(),
        summary: safeText(2000).default(""),
        difficulty: z.enum(DIFFICULTIES).default("beginner"),
        estimatedMinutes: z.number().int().min(1).max(100000).default(20),
        tags: z.array(z.string().max(60)).max(30).default([]),
        language: z.string().max(40).default("en"),
      })
      .strict(),
    objectives: z.array(safeText(1000)).max(30).default([]),
    introduction: safeText(20000).default(""),
    blocks: z.array(blockSchema).max(500).default([]),
    summary: z.array(safeText(2000)).max(50).default([]),
    skills: z.array(z.string().max(80)).max(30).default([]),
  })
  .strict()
  .superRefine((doc, ctx) => {
    const ids = new Set<string>();
    for (const b of doc.blocks) {
      if (ids.has(b.id)) ctx.addIssue({ code: "custom", message: `duplicate block id ${b.id}` });
      ids.add(b.id);
      if (b.type === "quiz" && b.answer >= b.options.length)
        ctx.addIssue({ code: "custom", message: "quiz answer index out of range" });
      if (b.type === "table") {
        const width = b.rows[0]?.length ?? 0;
        if (b.rows.some((r) => r.length !== width))
          ctx.addIssue({ code: "custom", message: "table rows must have equal width" });
      }
    }
  });
export type LessonDocument = z.infer<typeof lessonDocumentSchema>;

export function emptyDocument(title: string, slug?: string): LessonDocument {
  return {
    meta: { title, slug, summary: "", difficulty: "beginner", estimatedMinutes: 20, tags: [], language: "en" },
    objectives: [], introduction: "", blocks: [], summary: [], skills: [],
  };
}

/** Strip answer keys / private material for learner serialization. */
export function learnerDocument(doc: LessonDocument): unknown {
  return {
    ...doc,
    blocks: doc.blocks.map((b) => {
      if (b.type === "quiz") {
        const { answer: _a, explanation: _e, ...rest } = b;
        return rest;
      }
      return b;
    }),
  };
}

export interface QualityCheck {
  id: string; label: string; passed: boolean; severity: "blocking" | "warning"; detail: string;
}
/** Automated structural quality gates. Passing is NOT accuracy approval:
 *  human editorial review remains required before publishing. */
export function validateDocument(doc: LessonDocument): QualityCheck[] {
  const checks: QualityCheck[] = [];
  const add = (id: string, label: string, passed: boolean, severity: "blocking" | "warning", detail: string) =>
    checks.push({ id, label, passed, severity, detail });
  add("metadata", "Title, summary and difficulty present", Boolean(doc.meta.title && doc.meta.summary), "blocking",
    doc.meta.summary ? "Metadata complete." : "Add a lesson summary.");
  add("objectives", "Learning objectives defined", doc.objectives.length > 0, "blocking",
    doc.objectives.length ? `${doc.objectives.length} objective(s).` : "Add at least one measurable objective.");
  add("blocks", "Lesson has content blocks", doc.blocks.length > 0, "blocking",
    doc.blocks.length ? `${doc.blocks.length} block(s).` : "Add content blocks.");
  const images = doc.blocks.filter((b) => b.type === "image");
  add("alt-text", "Images have alt text", images.every((b) => b.type !== "image" || b.alt.trim().length > 0), "blocking",
    images.length ? "Alt text checked on image blocks." : "No image blocks.");
  const quizzes = doc.blocks.filter((b) => b.type === "quiz");
  add("quiz-answers", "Quiz blocks have valid answers and explanations",
    quizzes.every((b) => b.type !== "quiz" || (b.answer < b.options.length && b.explanation.trim().length > 0)), "blocking",
    quizzes.length ? "Quiz answer keys validated server-side." : "No inline quiz blocks.");
  add("summary", "Summary present", doc.summary.length > 0 || doc.blocks.some((b) => b.type === "summary"), "warning",
    "A closing summary helps retention.");
  add("exercise", "Practice exercise present", doc.blocks.some((b) => b.type === "exercise"), "warning",
    "Consider adding a coding exercise.");
  add("resources", "Further resources linked", doc.blocks.some((b) => b.type === "resource"), "warning",
    "Consider linking official documentation.");
  const headings = doc.blocks.filter((b) => b.type === "heading").length;
  add("structure", "Section headings present", headings > 0 || doc.blocks.length <= 3, "warning",
    headings ? `${headings} section(s).` : "Long lessons should have headings.");
  return checks;
}
export const blockingFailures = (checks: QualityCheck[]) =>
  checks.filter((c) => !c.passed && c.severity === "blocking");

// ---- Assessments ----
export const QUESTION_KINDS = ["single", "multi", "true_false", "short", "matching", "ordering", "code_output"] as const;
export const questionSchema = z
  .object({
    kind: z.enum(QUESTION_KINDS),
    prompt: safeText(5000).min(1),
    options: z.array(safeText(1000)).max(20).default([]),
    correct: z.unknown(),
    explanation: safeText(5000).default(""),
    points: z.number().int().min(1).max(100).default(1),
    difficulty: z.enum(DIFFICULTIES).default("beginner"),
  })
  .strict()
  .superRefine((q, ctx) => {
    if (["single", "multi", "ordering", "matching"].includes(q.kind) && q.options.length < 2)
      ctx.addIssue({ code: "custom", message: `${q.kind} needs at least 2 options` });
    if (q.kind === "single" && !(typeof q.correct === "number" && q.correct >= 0 && q.correct < q.options.length))
      ctx.addIssue({ code: "custom", message: "single correct must be an option index" });
    if (q.kind === "multi" && !(Array.isArray(q.correct) && q.correct.length > 0 && q.correct.every((n) => typeof n === "number" && n >= 0 && n < q.options.length)))
      ctx.addIssue({ code: "custom", message: "multi correct must be option indexes" });
    if (q.kind === "true_false" && typeof q.correct !== "boolean")
      ctx.addIssue({ code: "custom", message: "true_false correct must be boolean" });
    if (["short", "code_output"].includes(q.kind) && !(typeof q.correct === "string" && q.correct.trim().length > 0))
      ctx.addIssue({ code: "custom", message: `${q.kind} correct must be expected text` });
    if (q.kind === "ordering" && !(Array.isArray(q.correct) && q.correct.length === q.options.length))
      ctx.addIssue({ code: "custom", message: "ordering correct must order every option" });
    if (q.kind === "matching" && !(Array.isArray(q.correct) && q.correct.length > 0))
      ctx.addIssue({ code: "custom", message: "matching correct must be pairs" });
  });
export type QuestionInput = z.infer<typeof questionSchema>;

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
export function gradeAnswer(kind: string, correct: unknown, answer: unknown): boolean {
  switch (kind) {
    case "single": case "true_false": return answer === correct;
    case "multi": case "ordering":
      return Array.isArray(answer) && Array.isArray(correct) &&
        answer.length === correct.length &&
        (kind === "multi"
          ? [...answer].sort().join(",") === [...correct].sort().join(",")
          : answer.join(",") === correct.join(","));
    case "short": case "code_output": return norm(answer) === norm(correct);
    case "matching":
      return Array.isArray(answer) && Array.isArray(correct) &&
        JSON.stringify([...answer].map(String).sort()) === JSON.stringify([...correct].map(String).sort());
    default: return false;
  }
}

// ---- Markdown (bounded, one authoritative structured doc) ----
export function documentToMarkdown(doc: LessonDocument): string {
  const out: string[] = [`# ${doc.meta.title}`, ""];
  if (doc.meta.summary) out.push(doc.meta.summary, "");
  if (doc.objectives.length) out.push("## Objectives", ...doc.objectives.map((o) => `- ${o}`), "");
  if (doc.introduction) out.push(doc.introduction, "");
  for (const b of doc.blocks) {
    switch (b.type) {
      case "paragraph": out.push(b.text, ""); break;
      case "heading": out.push(`${"#".repeat(b.level)} ${b.title}`, ""); break;
      case "list": out.push(...b.items.map((i, n) => (b.ordered ? `${n + 1}. ${i}` : `- ${i}`)), ""); break;
      case "checklist": out.push(...b.items.map((i) => `- [${i.done ? "x" : " "}] ${i.text}`), ""); break;
      case "quote": out.push(`> ${b.text}`, ""); break;
      case "callout": out.push(`> **${b.title}**`, `> ${b.text}`, ""); break;
      case "table": out.push(...b.rows.map((r) => `| ${r.join(" | ")} |`), ""); break;
      case "code": case "terminal": case "file-tree":
        out.push("```" + (b.type === "code" ? b.language : ""), b.code, "```", ""); break;
      case "image": out.push(`![${b.alt}](${b.url})`, ""); break;
      case "resource": out.push(`- [${b.title}](${b.url})`, ""); break;
      case "divider": out.push("---", ""); break;
      case "summary": case "objective": out.push(...b.items.map((i) => `- ${i}`), ""); break;
      case "diagram": out.push("```mermaid", b.source, "```", ""); break;
      case "video": out.push(`[Video: ${b.title ?? b.url}](${b.url})`, ""); break;
      case "quiz": out.push(`**Quiz: ${b.title}**`, b.text, ...b.options.map((o) => `- ${o}`), ""); break;
      case "exercise": out.push(`**Exercise: ${b.title}**`, b.text, "```" + b.language, b.code, "```", ""); break;
    }
  }
  if (doc.summary.length) out.push("## Summary", ...doc.summary.map((s) => `- ${s}`), "");
  return out.join("\n");
}

let mdSeq = 0;
export function markdownToDocument(markdown: string, title: string): LessonDocument {
  if (markdown.length > 200_000) throw new Error("markdown too large");
  const lines = markdown.split(/\r?\n/);
  const blocks: LessonBlock[] = [];
  const id = () => `md-${++mdSeq}`;
  let i = 0; let docTitle = title;
  while (i < lines.length) {
    const line = lines[i];
    if (/^#\s+/.test(line) && blocks.length === 0) { docTitle = line.replace(/^#\s+/, "").trim() || title; i++; continue; }
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim() || "javascript"; const buf: string[] = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      blocks.push(lang === "mermaid"
        ? { id: id(), type: "diagram", source: buf.join("\n") }
        : { id: id(), type: "code", language: lang, code: buf.join("\n"), copyable: true });
      continue;
    }
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) { blocks.push({ id: id(), type: "heading", title: h[2], level: h[1].length }); i++; continue; }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ""));
      blocks.push({ id: id(), type: "list", items, ordered: false }); continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
      blocks.push({ id: id(), type: "quote", text: buf.join(" ") }); continue;
    }
    if (line.trim()) {
      const buf = [line.trim()]; i++;
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*[-*]\s|\s*>)/.test(lines[i])) buf.push(lines[i++].trim());
      blocks.push({ id: id(), type: "paragraph", text: buf.join(" "), richText: undefined }); continue;
    }
    i++;
  }
  return lessonDocumentSchema.parse({
    meta: { title: docTitle, summary: "", difficulty: "beginner", estimatedMinutes: 20, tags: [], language: "en" },
    objectives: [], introduction: "", blocks, summary: [], skills: [],
  });
}

/** Sanitize SVG: strip scripts, event handlers, foreignObject, external refs. */
export function sanitizeSvg(svg: string): string {
  return svg
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject\s*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|xlink:href)\s*=\s*"(?!#)[^"]*"/gi, "")
    .replace(/javascript\s*:/gi, "");
}

export function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "untitled";
}

/** Deterministic template generation (labelled simulation until B17).
 *  No provider call, no invented URLs/citations, draft-only output. */
export function templateGeneration(input: {
  topic: string; audience?: string; difficulty?: string; courseCount?: number; modulesPerCourse?: number; lessonsPerModule?: number;
}) {
  const courses = Math.min(Math.max(input.courseCount ?? 2, 1), 6);
  const modules = Math.min(Math.max(input.modulesPerCourse ?? 2, 1), 6);
  const lessons = Math.min(Math.max(input.lessonsPerModule ?? 3, 1), 8);
  return {
    provider: "simulation-template",
    label: "Template simulation — no AI provider was called. Review and edit before importing as draft.",
    path: {
      title: `${input.topic} Learning Path`,
      description: `Draft outline for ${input.topic}${input.audience ? ` for ${input.audience}` : ""}. Human review required.`,
      difficulty: input.difficulty ?? "beginner",
      courses: Array.from({ length: courses }, (_, ci) => ({
        title: `${input.topic} Course ${ci + 1}`,
        description: "Draft course outline generated from a deterministic template.",
        modules: Array.from({ length: modules }, (_, mi) => ({
          title: `Module ${ci + 1}.${mi + 1}: Core Concepts`,
          lessons: Array.from({ length: lessons }, (_, li) => ({
            title: `${input.topic} Lesson ${ci + 1}.${mi + 1}.${li + 1}`,
            objectives: [`Explain a core ${input.topic} concept`, "Apply it in a small exercise"],
            blocks: [
              { id: `gen-${ci}-${mi}-${li}-p`, type: "paragraph", text: `Draft introduction to this ${input.topic} lesson. Replace with reviewed content.` },
              { id: `gen-${ci}-${mi}-${li}-s`, type: "summary", title: "Summary", items: ["Review the key idea", "Complete the practice exercise"] },
            ],
          })),
        })),
      })),
    },
  };
}
