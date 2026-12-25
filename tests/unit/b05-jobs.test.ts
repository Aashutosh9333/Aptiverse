import { describe, expect, it } from "vitest";
import {
  canTransitionApplication, canTransitionJob, computeMatch,
  isJobPubliclyEligible, jobAvailability, safeUrl, signDocumentToken,
  slugify, validateScreeningAnswer, verifyDocumentToken,
} from "../../apps/api/src/modules/jobs/core";
import type { SkillVerification } from "../../apps/api/src/modules/profiles/core";

const ver = (level: 1 | 2 | 3): SkillVerification => ({
  level,
  label: level === 3 ? "Verified evidence" : level === 2 ? "Learning-backed" : "Self-reported",
  evidenceCount: level === 3 ? 1 : 0,
  evidenceIds: level === 3 ? ["ev1"] : [],
  learningSignals: level === 2 ? ["Project: X"] : [],
});

describe("skill matching (B05)", () => {
  it("weights required 70 / preferred 30 with 3-level points", () => {
    const match = computeMatch(
      [
        { name: "JavaScript", kind: "required" },
        { name: "React", kind: "required" },
        { name: "PostgreSQL", kind: "preferred" },
      ],
      new Set(["react"]),
      new Map([["javascript", ver(3)], ["react", ver(1)]]),
    );
    // required avg (1 + 0.6)/2 = 0.8; preferred 0 => 0.8*0.7 = 56%
    expect(match.coveragePercent).toBe(56);
    expect(match.required.skills[0].representation).toBe("verified");
    expect(match.required.skills[0].evidenceIds).toEqual(["ev1"]);
    expect(match.required.skills[1].representation).toBe("self-reported");
    expect(match.preferred.skills[0].representation).toBe("not-represented");
    expect(match.gaps.map((g) => g.name)).toEqual(["PostgreSQL"]);
    expect(match.disclaimer).toContain("does not mean you lack the skill");
    expect(match.methodology).toContain("never used to auto-reject");
  });
  it("learning-backed scores 0.8 and redistributes when one set is empty", () => {
    const match = computeMatch(
      [{ name: "Node.js", kind: "required" }],
      new Set(),
      new Map([["node.js", ver(2)]]),
    );
    expect(match.coveragePercent).toBe(80);
    expect(match.required.skills[0].representation).toBe("learning-backed");
  });
  it("no skills means null coverage, not fabricated 0/100", () => {
    expect(computeMatch([], new Set(), new Map()).coveragePercent).toBeNull();
  });
  it("claimed-only skill is self-reported even without verification map entry", () => {
    const match = computeMatch(
      [{ name: "Go", kind: "required" }], new Set(["go"]), new Map(),
    );
    expect(match.coveragePercent).toBe(60);
  });
});

describe("job publication + eligibility (B05)", () => {
  it("transition matrix", () => {
    expect(canTransitionJob("DRAFT", "PUBLISHED")).toBe(true);
    expect(canTransitionJob("PUBLISHED", "PAUSED")).toBe(true);
    expect(canTransitionJob("PAUSED", "PUBLISHED")).toBe(true);
    expect(canTransitionJob("CLOSED", "PUBLISHED")).toBe(true);
    expect(canTransitionJob("ARCHIVED", "PUBLISHED")).toBe(false);
    expect(canTransitionJob("DRAFT", "PAUSED")).toBe(false);
  });
  it("expired published jobs are ineligible", () => {
    const past = new Date(Date.now() - 1000);
    expect(isJobPubliclyEligible({ status: "PUBLISHED", deadlineAt: past })).toBe(false);
    expect(jobAvailability({ status: "PUBLISHED", deadlineAt: past })).toBe("expired");
    expect(isJobPubliclyEligible({ status: "PAUSED", deadlineAt: null })).toBe(false);
    expect(isJobPubliclyEligible({ status: "PUBLISHED", deadlineAt: null })).toBe(true);
  });
});

describe("application lifecycle (B05)", () => {
  it("candidate path and terminal states", () => {
    expect(canTransitionApplication("DRAFT", "SUBMITTED")).toBe(true);
    expect(canTransitionApplication("SUBMITTED", "WITHDRAWN")).toBe(true);
    expect(canTransitionApplication("SUBMITTED", "HIRED")).toBe(false);
    expect(canTransitionApplication("HIRED", "WITHDRAWN")).toBe(false);
    expect(canTransitionApplication("REJECTED", "UNDER_REVIEW")).toBe(false);
    expect(canTransitionApplication("OFFERED", "HIRED")).toBe(true);
  });
});

describe("screening validation (B05)", () => {
  const q = (type: string, extra = {}) => ({
    id: "q1", prompt: "Q?", type, required: true,
    options: null, minValue: null, maxValue: null, maxLength: null, ...extra,
  });
  it("accepts each type", () => {
    expect(validateScreeningAnswer(q("short_text"), "hi")).toBe("hi");
    expect(validateScreeningAnswer(q("yes_no"), true)).toBe(true);
    expect(validateScreeningAnswer(q("single_choice", { options: ["a", "b"] }), "b")).toBe("b");
    expect(validateScreeningAnswer(q("multi_choice", { options: ["a", "b"] }), ["a", "a"])).toEqual(["a"]);
    expect(validateScreeningAnswer(q("numeric", { minValue: 0, maxValue: 10 }), 5)).toBe(5);
    expect(validateScreeningAnswer(q("url"), "https://example.com/x")).toContain("https://example.com");
  });
  it("rejects required-empty, bad option, out-of-range, unsafe URL, too long", () => {
    expect(() => validateScreeningAnswer(q("short_text"), "")).toThrow();
    expect(() => validateScreeningAnswer(q("single_choice", { options: ["a"] }), "z")).toThrow();
    expect(() => validateScreeningAnswer(q("numeric", { maxValue: 3 }), 9)).toThrow();
    expect(() => validateScreeningAnswer(q("url"), "javascript:alert(1)")).toThrow();
    expect(() => validateScreeningAnswer(q("short_text", { maxLength: 3 }), "abcd")).toThrow();
    expect(validateScreeningAnswer({ ...q("short_text"), required: false }, "")).toBeNull();
  });
});

describe("urls, slugs, document tokens (B05)", () => {
  it("safeUrl allows http(s) only", () => {
    expect(safeUrl("https://example.com")).toBeTruthy();
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("data:text/html,x")).toBeNull();
    expect(safeUrl("//example.com")).toBeNull();
    expect(slugify("Frontend Dev (Demo)!")).toBe("frontend-dev-demo");
  });
  it("signed token verifies only for its document and before expiry", () => {
    const token = signDocumentToken("doc1", "user1", 300);
    expect(verifyDocumentToken(token, "doc1")).toBe(true);
    expect(verifyDocumentToken(token, "doc2")).toBe(false);
    expect(verifyDocumentToken(signDocumentToken("doc1", "user1", -10), "doc1")).toBe(false);
    expect(verifyDocumentToken("garbage", "doc1")).toBe(false);
  });
});
