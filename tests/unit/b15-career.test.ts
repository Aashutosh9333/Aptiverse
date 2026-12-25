import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
// pdf-lib is an apps/api dependency; resolve it from there (helpers pattern).
const requireFromApi = createRequire(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "../../apps/api/package.json"),
);
const { PDFDocument } = requireFromApi("pdf-lib");
import {
  READINESS_LABEL, aggregateSkills, analyzeAts, analyzeResumeQuality,
  classifyGaps, computeReadiness, coverLetterTemplate, emptyResumeContent,
  generateRoadmapItems, matchJob, renderPdf, resumePdfBlocks,
  resumeToText, summaryTemplate,
} from "../../apps/api/src/modules/career/core";

// B15 unit: provenance/gaps/readiness/roadmap/resume analysis/ATS/job
// matching/templates/PDF rendering. Honesty rules are asserted, not
// just maths: readiness is never a hiring probability, self-reported
// is never verified, ATS is a heuristic.

describe("skill provenance + gaps", () => {
  it("aggregates strongest provenance and reconciles B04 levels", () => {
    const agg = aggregateSkills([
      { skillName: "React", provenance: "SELF_REPORTED", source: "claim" },
      { skillName: "react", provenance: "PROJECT_BACKED", source: "project" },
      { skillName: "Node.js", provenance: "SELF_REPORTED", source: "claim" },
    ]);
    const react = agg.find((a) => a.normalized === "react")!;
    expect(react.provenance).toBe("PROJECT_BACKED");
    expect(react.b04Level).toBe(2);
    expect(agg.find((a) => a.skillName === "Node.js")!.b04Level).toBe(1);
  });
  it("classifies satisfied/partial/missing/insufficient honestly", () => {
    const gaps = classifyGaps(
      [
        { skillName: "React", category: "Frontend", level: "intermediate", importance: "required", weight: 2 },
        { skillName: "PostgreSQL", category: "Backend", level: "intermediate", importance: "required", weight: 2 },
        { skillName: "Docker", category: "DevOps", level: "foundational", importance: "recommended", weight: 1 },
        { skillName: "GraphQL", category: "Backend", level: "foundational", importance: "recommended", weight: 1 },
      ],
      aggregateSkills([
        { skillName: "React", provenance: "VERIFIED_EVIDENCE", source: "B03" },
        { skillName: "PostgreSQL", provenance: "LEARNING_BACKED", source: "B01" },
        { skillName: "Docker", provenance: "SELF_REPORTED", source: "claim" },
      ]),
    );
    expect(gaps.map((g) => g.classification)).toEqual([
      "SATISFIED", "PARTIALLY_SUPPORTED", "INSUFFICIENT_EVIDENCE", "MISSING",
    ]);
    expect(gaps[2].explanation).toMatch(/not a verified/i);
    expect(gaps[3].explanation).toMatch(/not proof of missing ability/i);
  });
});

describe("readiness", () => {
  it("labels correctly, renormalises unavailable interview component", () => {
    const r = computeReadiness({
      skillCoverage: 0.5, learningCompletion: 0.4, projects: 0.5,
      verifiedEvidence: 0, resumePreparation: 1, interviewPreparation: null,
    });
    expect(r.label).toBe(READINESS_LABEL);
    expect(r.label).not.toMatch(/hiring|placement|salary/i);
    expect(r.disclaimer).toMatch(/not a hiring probability/i);
    expect(r.dataCoverage).toBe(0.9);
    const interview = r.components.find((c) => c.key === "interviewPreparation")!;
    expect(interview.available).toBe(false);
    expect(interview.explanation).toMatch(/B16/);
    // (50*35 + 40*15 + 50*20 + 0*10 + 100*10) / 90 = 48.3 -> 48
    expect(r.score).toBe(48);
  });
  it("handles all-missing data without NaN", () => {
    const r = computeReadiness({
      skillCoverage: null, learningCompletion: null, projects: null,
      verifiedEvidence: null, resumePreparation: null, interviewPreparation: null,
    });
    expect(r.score).toBe(0);
    expect(r.dataCoverage).toBe(0);
  });
});

describe("roadmap", () => {
  it("orders phases and targets gaps", () => {
    const gaps = classifyGaps(
      [{ skillName: "PostgreSQL", category: "Backend", level: "intermediate", importance: "required", weight: 2 }],
      [],
    );
    const items = generateRoadmapItems(gaps, "Full Stack Developer");
    expect(items[0].phase).toBe("foundation");
    expect(items.some((i) => i.title.includes("PostgreSQL"))).toBe(true);
    expect(items.at(-1)!.phase).toBe("application");
  });
});

describe("resume analysis", () => {
  const good = () => {
    const c = emptyResumeContent("Alex Morgan", "alex@example.com");
    c.personal.title = "Full Stack Developer";
    c.summary = "Full-stack developer building documented, review-backed web applications.";
    c.skills = ["React", "TypeScript", "Node.js", "PostgreSQL"];
    c.sections[1].entries = [{
      id: "p1", heading: "Learning Platform", subheading: "", location: "",
      start: "2026-01", end: "Present",
      bullets: ["Built booking and ledger workflows with tests."], url: "",
    }];
    return c;
  };
  it("flags missing contact, placeholders, duplicate skills", () => {
    const c = emptyResumeContent("", "not-an-email");
    c.skills = ["React", "react"];
    c.summary = "TODO write summary";
    const codes = analyzeResumeQuality(c).map((f) => f.code);
    expect(codes).toContain("MISSING_CONTACT");
    expect(codes).toContain("PLACEHOLDER");
    expect(codes).toContain("DUPLICATE_SKILL");
  });
  it("ATS is a labelled heuristic with keyword coverage", () => {
    const ats = analyzeAts(good(), "minimal-ats", ["React", "Kubernetes"]);
    expect(ats.heuristic).toBe(true);
    expect(ats.disclaimer).toMatch(/cannot guarantee/i);
    expect(ats.keywordCoverage?.matched).toContain("React");
    expect(ats.keywordCoverage?.missing).toContain("Kubernetes");
    expect(ats.score).toBeGreaterThan(50);
  });
  it("text export contains standard headings", () => {
    const text = resumeToText(good());
    expect(text).toContain("TECHNICAL SKILLS");
    expect(text).toContain("PROJECTS");
  });
});

describe("job matching + templates", () => {
  it("explains match without hiring probability", () => {
    const m = matchJob(
      {
        requiredSkills: ["React", "Node.js"], preferredSkills: ["TypeScript"],
        experienceMinYears: 0, employmentType: "full-time",
        workplaceType: "remote", location: "Pune",
      },
      aggregateSkills([{ skillName: "React", provenance: "PROJECT_BACKED", source: "p" }]),
      { employmentTypes: ["full-time"], workModes: ["remote"], locations: ["Pune"], experienceYears: null },
    );
    expect(m.matching).toEqual(["React"]);
    expect(m.missing).toEqual(["Node.js"]);
    expect(m.explanation).toMatch(/not a hiring probability/i);
  });
  it("summary/cover templates never invent years or achievements", () => {
    const s = summaryTemplate("fresher", { roleTitle: "Full Stack Developer", skills: ["React"], projectCount: 2 });
    expect(s).not.toMatch(/\d+\+? years/i);
    const letter = coverLetterTemplate({ name: "Alex", position: "Developer", company: "Acme", skills: ["React"] });
    expect(letter.body).toMatch(/Edit:/);
  });
});

describe("PDF rendering", () => {
  it("produces a valid selectable-text PDF at A4 size", async () => {
    const c = emptyResumeContent("Alex Morgan", "alex@example.com");
    c.summary = "Full-stack developer with documented project work and formal review evidence.";
    c.skills = ["React", "Node.js"];
    const bytes = await renderPdf("Alex Morgan Resume", resumePdfBlocks(c), "A4");
    expect(Buffer.from(bytes.subarray(0, 5)).toString()).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(Math.round(width)).toBe(595);
    expect(Math.round(height)).toBe(842);
    expect(doc.getTitle()).toContain("Alex Morgan");
  });
  it("paginates long documents", async () => {
    const blocks = [{ heading: "Long", lines: Array.from({ length: 200 }, (_, i) => `Line ${i} with enough text to wrap across the page width for pagination testing purposes.`) }];
    const bytes = await renderPdf("Long", blocks, "LETTER");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });
});
