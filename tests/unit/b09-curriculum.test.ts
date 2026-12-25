import { describe, expect, it } from "vitest";
import {
  blockingFailures, documentToMarkdown, emptyDocument, gradeAnswer,
  learnerDocument, lessonDocumentSchema, markdownToDocument, questionSchema,
  sanitizeSvg, slugify, templateGeneration, validateDocument,
} from "../../apps/api/src/modules/curriculum/content";
import {
  hasCycle, legacyStatus, permissionsFor, ROLE_PERMISSIONS,
} from "../../apps/api/src/modules/curriculum/core";

// B09 unit: permission matrix, content schema/sanitization, grading,
// markdown round-trip, quality gates, cycle detection, template generation.
describe("permissions (B09)", () => {
  it("learner and B03 reviewer roles grant nothing", () => {
    expect(permissionsFor([], "learner")).toEqual([]);
    expect(permissionsFor([], "reviewer")).toEqual([]);
    expect(permissionsFor(["CONTENT_REVIEWER"])).toContain("curriculum.review");
    expect(permissionsFor(["CONTENT_REVIEWER"])).not.toContain("curriculum.lessons.write");
    expect(permissionsFor(["CONTENT_REVIEWER"])).not.toContain("curriculum.publish");
  });
  it("author cannot publish or review; publisher cannot author", () => {
    expect(ROLE_PERMISSIONS.CONTENT_AUTHOR).not.toContain("curriculum.publish");
    expect(ROLE_PERMISSIONS.CONTENT_AUTHOR).not.toContain("curriculum.review");
    expect(ROLE_PERMISSIONS.CONTENT_PUBLISHER).not.toContain("curriculum.lessons.write");
    expect(ROLE_PERMISSIONS.CURRICULUM_ARCHITECT).toContain("curriculum.structure.write");
    expect(permissionsFor([], "admin").length).toBeGreaterThan(10);
  });
  it("legacy status sync", () => {
    expect(legacyStatus("PUBLISHED")).toBe("live");
    expect(legacyStatus("ARCHIVED")).toBe("archived");
    expect(legacyStatus("DRAFT", "coming-soon")).toBe("coming-soon");
    expect(legacyStatus("IN_REVIEW")).toBe("draft");
  });
});

describe("lesson document schema (B09)", () => {
  const doc = () => ({
    meta: { title: "Closures", summary: "s", difficulty: "beginner", estimatedMinutes: 20, tags: [], language: "en" },
    objectives: ["Explain closures"], introduction: "",
    blocks: [
      { id: "a", type: "paragraph", text: "Hello" },
      { id: "b", type: "code", language: "javascript", code: "const x = 1;", copyable: true },
      { id: "c", type: "quiz", title: "Q", text: "?", options: ["A", "B"], answer: 0, explanation: "A" },
      { id: "d", type: "summary", title: "Summary", items: ["one"] },
    ],
    summary: ["one"], skills: [],
  });
  it("accepts structured blocks, rejects executable markup and dup ids", () => {
    expect(lessonDocumentSchema.safeParse(doc()).success).toBe(true);
    const evil = doc(); evil.blocks[0] = { id: "a", type: "paragraph", text: "<script>alert(1)</script>" } as never;
    expect(lessonDocumentSchema.safeParse(evil).success).toBe(false);
    const dup = doc(); dup.blocks[1] = { ...dup.blocks[1], id: "a" } as never;
    expect(lessonDocumentSchema.safeParse(dup).success).toBe(false);
    const badQuiz = doc(); (badQuiz.blocks[2] as { answer: number }).answer = 9;
    expect(lessonDocumentSchema.safeParse(badQuiz).success).toBe(false);
  });
  it("learner document strips quiz answer keys", () => {
    const parsed = lessonDocumentSchema.parse(doc());
    const learner = learnerDocument(parsed) as { blocks: Record<string, unknown>[] };
    const quiz = learner.blocks.find((b) => b.type === "quiz")!;
    expect(quiz.answer).toBeUndefined();
    expect(quiz.explanation).toBeUndefined();
  });
  it("quality gates block missing objectives/summary/alt", () => {
    const empty = emptyDocument("T");
    expect(blockingFailures(validateDocument(empty)).length).toBeGreaterThan(0);
    const parsed = lessonDocumentSchema.parse(doc());
    expect(blockingFailures(validateDocument(parsed))).toEqual([]);
  });
  it("markdown round-trip keeps headings, code and lists", () => {
    const parsed = lessonDocumentSchema.parse(doc());
    const md = documentToMarkdown(parsed);
    expect(md).toContain("# Closures");
    const back = markdownToDocument("# Title\n\n## Section\n\n- one\n- two\n\n```js\nconst x=1;\n```\n\nText here.", "T");
    expect(back.blocks.map((b) => b.type)).toEqual(["heading", "list", "code", "paragraph"]);
  });
});

describe("assessment grading + questions (B09)", () => {
  it("grades every question kind server-side", () => {
    expect(gradeAnswer("single", 1, 1)).toBe(true);
    expect(gradeAnswer("multi", [0, 2], [2, 0])).toBe(true);
    expect(gradeAnswer("true_false", false, false)).toBe(true);
    expect(gradeAnswer("short", "Closure", " closure ")).toBe(true);
    expect(gradeAnswer("code_output", "1,2,3", "1,2,3")).toBe(true);
    expect(gradeAnswer("ordering", [2, 0, 1], [2, 0, 1])).toBe(true);
    expect(gradeAnswer("matching", ["a-1", "b-2"], ["b-2", "a-1"])).toBe(true);
    expect(gradeAnswer("single", 1, 0)).toBe(false);
  });
  it("question schema rejects invalid answer keys", () => {
    expect(questionSchema.safeParse({ kind: "single", prompt: "?", options: ["A"], correct: 0 }).success).toBe(false);
    expect(questionSchema.safeParse({ kind: "single", prompt: "?", options: ["A", "B"], correct: 5 }).success).toBe(false);
    expect(questionSchema.safeParse({ kind: "true_false", prompt: "?", correct: true }).success).toBe(true);
  });
});

describe("misc (B09)", () => {
  it("prerequisite cycle detection", () => {
    const e = (s: string, t: string) => ({ sourceType: "topic", sourceId: s, targetType: "topic", targetId: t });
    expect(hasCycle([e("a", "b"), e("b", "c")])).toBe(false);
    expect(hasCycle([e("a", "b"), e("b", "a")])).toBe(true);
  });
  it("svg sanitization strips scripts/handlers/external refs", () => {
    const out = sanitizeSvg('<svg onload="x()"><script>alert(1)</script><a href="https://evil.example"><rect/></a></svg>');
    expect(out).not.toContain("script");
    expect(out).not.toContain("onload");
    expect(out).not.toContain("evil.example");
  });
  it("template generation is labelled simulation, bounded, no URLs", () => {
    const out = templateGeneration({ topic: "Go", courseCount: 99, lessonsPerModule: 99 });
    expect(out.provider).toBe("simulation-template");
    expect(out.label).toContain("no AI provider");
    expect(out.path.courses.length).toBeLessThanOrEqual(6);
    expect(JSON.stringify(out)).not.toContain("http");
  });
  it("slugify", () => {
    expect(slugify("Hello, World! 2026")).toBe("hello-world-2026");
  });
});
