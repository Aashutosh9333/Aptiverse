import { describe, expect, it } from "vitest";
import {
  legacyToOutcome,
  outcomeToLegacy,
  submissionStatusFor,
} from "../../apps/api/src/modules/reviews/core";
import {
  RUBRIC_DEFS,
  acceptanceAllowed,
  computeScore,
  criterionPassed,
} from "../../apps/api/src/modules/reviews/rubrics";

// B03 unit: deterministic rubric scoring + state-machine mapping.
// Acceptance preserves the pre-B03 rule exactly: all 10 required pass.

const required = (scores: (number | null)[]) =>
  scores.map((score, i) => ({
    criterionId: `c${i}`,
    required: true,
    weight: 1,
    maxScore: 1,
    score,
  }));

describe("B03 rubric definitions", () => {
  it("defines contribution + project rubrics with 10 required criteria each", () => {
    expect(RUBRIC_DEFS.map((r) => r.domain).sort()).toEqual([
      "contribution",
      "project",
    ]);
    for (const rubric of RUBRIC_DEFS) {
      expect(rubric.criteria.filter((c) => c.required)).toHaveLength(10);
      expect(rubric.criteria.filter((c) => !c.required).length).toBeGreaterThan(0);
      expect(rubric.passThreshold).toBe(100);
      const keys = rubric.criteria.map((c) => c.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe("B03 scoring", () => {
  it("all required pass = 100 and acceptance allowed", () => {
    const score = computeScore(required(Array(10).fill(1)));
    expect(score.totalScore).toBe(100);
    expect(score.criteriaPassed).toBe(10);
    expect(score.allRequiredPassed).toBe(true);
    expect(acceptanceAllowed(score, 100)).toBe(true);
  });

  it("9/10 = 90 and acceptance blocked (threshold preserved)", () => {
    const score = computeScore(required([...Array(9).fill(1), 0]));
    expect(score.totalScore).toBe(90);
    expect(score.failedRequired).toHaveLength(1);
    expect(acceptanceAllowed(score, 100)).toBe(false);
  });

  it("missing required criteria are reported, scored as zero", () => {
    const score = computeScore(required([...Array(8).fill(1), null, null]));
    expect(score.missingRequired).toHaveLength(2);
    expect(score.totalScore).toBe(80);
    expect(score.allRequiredPassed).toBe(false);
  });

  it("optional criteria never block or rescue acceptance", () => {
    const withOptionalFail = computeScore([
      ...required(Array(10).fill(1)),
      { criterionId: "o1", required: false, weight: 1, maxScore: 1, score: 0 },
    ]);
    expect(withOptionalFail.totalScore).toBe(100);
    expect(withOptionalFail.optionalScore).toBe(0);
    expect(acceptanceAllowed(withOptionalFail, 100)).toBe(true);

    const withOptionalPass = computeScore([
      ...required([...Array(9).fill(1), 0]),
      { criterionId: "o1", required: false, weight: 5, maxScore: 1, score: 1 },
    ]);
    expect(withOptionalPass.totalScore).toBe(90);
    expect(acceptanceAllowed(withOptionalPass, 100)).toBe(false);
  });

  it("weighted required scoring is deterministic", () => {
    const score = computeScore([
      { criterionId: "a", required: true, weight: 3, maxScore: 2, score: 2 },
      { criterionId: "b", required: true, weight: 1, maxScore: 1, score: 0 },
    ]);
    expect(score.totalScore).toBe(75);
    expect(criterionPassed(2, 2)).toBe(true);
    expect(criterionPassed(1.5, 2)).toBe(false);
  });
});

describe("B03 state machine mapping", () => {
  it("maps request states to the legacy submission status contract", () => {
    expect(submissionStatusFor("PENDING")).toBe("submitted");
    expect(submissionStatusFor("ASSIGNED")).toBe("submitted");
    expect(submissionStatusFor("IN_REVIEW")).toBe("under-review");
    expect(submissionStatusFor("DECIDED", "ACCEPTED")).toBe("accepted");
    expect(submissionStatusFor("DECIDED", "CHANGES_REQUESTED")).toBe(
      "changes-requested",
    );
    expect(submissionStatusFor("DECIDED", "REJECTED")).toBe("rejected");
    expect(submissionStatusFor("CANCELLED")).toBe("changes-requested");
    expect(submissionStatusFor("EXPIRED")).toBe("changes-requested");
  });

  it("round-trips legacy decisions and outcomes", () => {
    for (const legacy of ["accepted", "changes-requested", "rejected"]) {
      expect(outcomeToLegacy(legacyToOutcome(legacy))).toBe(legacy);
    }
  });
});
