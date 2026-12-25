import { describe, expect, it } from "vitest";
import {
  RUBRICS, mapOutcome, normalizeOutput, outputsMatch, rubricForCategory,
  sanitizeOutput, scoreRubric,
} from "../../apps/api/src/modules/practice/core";

// B16 unit: rubric weights/contributions, ungraded handling, output
// comparison, outcome mapping (infra != wrong answer), sanitization.
describe("rubrics", () => {
  it("weights sum to 100 for every rubric", () => {
    for (const r of Object.values(RUBRICS)) {
      expect(r.criteria.reduce((a, c) => a + c.weight, 0)).toBe(100);
    }
  });
  it("system-design example contributions 21.25/15/13/20/9 = 78.25", () => {
    const scored = scoreRubric(RUBRICS["system-design"], {
      technical: 85, "problem-solving": 75, efficiency: 65,
      architecture: 80, communication: 90,
    });
    expect(scored.criteria.map((c) => c.contribution))
      .toEqual([21.25, 15, 13, 20, 9]);
    expect(scored.score).toBe(78.25);
    expect(scored.coverage).toBe(1);
    expect(scored.note).toMatch(/not an employment probability/i);
  });
  it("ungraded subjective criteria are excluded, never zeroed", () => {
    const scored = scoreRubric(RUBRICS.coding, { technical: 80 });
    expect(scored.score).toBe(80);
    expect(scored.coverage).toBe(0.6);
    expect(scored.criteria.find((c) => c.key === "readability")!.score).toBeNull();
  });
  it("category rubric mapping", () => {
    expect(rubricForCategory("DSA").key).toBe("coding");
    expect(rubricForCategory("HR").key).toBe("behavioral");
    expect(rubricForCategory("DATABASE").key).toBe("technical");
  });
});
describe("output + outcomes", () => {
  it("normalizes trailing whitespace only", () => {
    expect(outputsMatch("0 1 \n", "0 1")).toBe(true);
    expect(outputsMatch("0  1", "0 1")).toBe(false);
    expect(normalizeOutput("a\r\nb\n\n")).toBe("a\nb");
  });
  it("infra failures map to SYSTEM_ERROR, never WRONG_ANSWER", () => {
    expect(mapOutcome("Internal Error")).toBe("SYSTEM_ERROR");
    expect(mapOutcome("")).toBe("SYSTEM_ERROR");
    expect(mapOutcome("Wrong Answer")).toBe("WRONG_ANSWER");
    expect(mapOutcome("Time Limit Exceeded")).toBe("TIME_LIMIT_EXCEEDED");
    expect(mapOutcome("Compilation Error")).toBe("COMPILE_ERROR");
    expect(mapOutcome("Accepted")).toBe("ACCEPTED");
  });
  it("sanitizes oversized output", () => {
    const big = "x".repeat(200_000);
    expect(sanitizeOutput(big).length).toBeLessThan(70_000);
    expect(sanitizeOutput(big)).toMatch(/truncated/);
  });
});
