import { describe, expect, it } from "vitest";
import {
  DEFAULT_STAGES, LIMITED_DEFINITIONS, PERMISSION_MATRIX,
  assertJobRelatedText, canMoveStage, candidateSummaryDto,
  containsProtectedTerm, grantFor, hashInvitationToken,
  newInvitationToken, sanitizeAuditMetadata, stageKeyForStatus,
} from "../../apps/api/src/modules/recruitment/core";
import { canTransitionApplication } from "../../apps/api/src/modules/jobs/core";

// B06 unit: permission matrix exactness, pipeline stage rules, sensitive
// content guards, audit sanitization, invitation tokens, viewer DTO.

const ROLES = ["owner", "admin", "recruiter", "hiring_manager", "interviewer", "viewer"] as const;
// Task matrix rows: [permission, owner, admin, recruiter, manager, interviewer, viewer]
const MATRIX: [string, ...string[]][] = [
  ["org.manage", "yes", "yes", "no", "no", "no", "no"],
  ["org.transfer", "yes", "no", "no", "no", "no", "no"],
  ["members.manage", "yes", "yes", "no", "no", "no", "no"],
  ["jobs.create", "yes", "yes", "yes", "no", "no", "no"],
  ["jobs.publish", "yes", "yes", "yes", "no", "no", "no"],
  ["team.manage", "yes", "yes", "limited", "limited", "no", "no"],
  ["candidates.review", "yes", "yes", "yes", "yes", "limited", "limited"],
  ["pipeline.move", "yes", "yes", "yes", "yes", "no", "no"],
  ["evaluations.submit", "yes", "yes", "yes", "yes", "yes", "no"],
  ["interviews.schedule", "yes", "yes", "yes", "yes", "no", "no"],
  ["offers.create", "yes", "yes", "yes", "limited", "no", "no"],
  ["offers.approve", "yes", "yes", "no", "yes", "no", "no"],
  ["hiring.confirm", "yes", "yes", "limited", "yes", "no", "no"],
  ["analytics.view", "yes", "yes", "yes", "yes", "no", "limited"],
];

describe("permission matrix (B06)", () => {
  it("matches the task matrix exactly for all 14 rows x 6 roles", () => {
    for (const [permission, ...expected] of MATRIX) {
      ROLES.forEach((role, i) => {
        expect(
          grantFor(role, permission as never) ?? "no",
          `${role} ${permission}`,
        ).toBe(expected[i]);
      });
    }
  });
  it("platform role names never grant org permissions", () => {
    expect(grantFor("admin-platform", "org.manage" as never)).toBeNull();
    expect(PERMISSION_MATRIX.owner["org.transfer"]).toBe("yes");
    expect(PERMISSION_MATRIX.admin["org.transfer"]).toBeUndefined();
  });
  it("every limited cell has a precise definition", () => {
    for (const key of [
      "recruiter.team.manage", "hiring_manager.team.manage",
      "hiring_manager.offers.create", "recruiter.hiring.confirm",
      "interviewer.candidates.review", "interviewer.documents.view",
      "viewer.candidates.review", "viewer.analytics.view",
    ]) {
      expect(LIMITED_DEFINITIONS[key], key).toBeTruthy();
      expect(LIMITED_DEFINITIONS[key].length).toBeGreaterThan(40);
    }
  });
});

describe("pipeline stages (B06)", () => {
  it("default stages in task order with candidate mapping", () => {
    expect(DEFAULT_STAGES.map((s) => s.label)).toEqual([
      "Applied", "Screening", "Shortlisted", "Technical Assessment",
      "Technical Interview", "HR Interview", "Offer", "Hired",
      "Rejected", "Withdrawn",
    ]);
    expect(DEFAULT_STAGES.find((s) => s.key === "offer")?.candidateStatus).toBe("OFFERED");
    expect(DEFAULT_STAGES.filter((s) => s.kind === "terminal").map((s) => s.key))
      .toEqual(["hired", "rejected", "withdrawn"]);
  });
  it("movement rules: active human moves, terminal locked, withdrawn candidate-only", () => {
    expect(canMoveStage("applied", "screening")).toBe(true);
    expect(canMoveStage("technical_interview", "screening")).toBe(true);
    expect(canMoveStage("applied", "rejected")).toBe(true);
    expect(canMoveStage("applied", "withdrawn")).toBe(false);
    expect(canMoveStage("hired", "screening")).toBe(false);
    expect(canMoveStage("rejected", "applied")).toBe(false);
    expect(canMoveStage("applied", "applied")).toBe(false);
    expect(canMoveStage("applied", "nope")).toBe(false);
  });
  it("status -> stage mapping covers B05 statuses", () => {
    expect(stageKeyForStatus("SUBMITTED")).toBe("applied");
    expect(stageKeyForStatus("UNDER_REVIEW")).toBe("screening");
    expect(stageKeyForStatus("COMPLETED")).toBe("hr_interview");
    expect(stageKeyForStatus("WITHDRAWN")).toBe("withdrawn");
  });
  it("candidate machine: hired only from offered, terminal locked", () => {
    expect(canTransitionApplication("SUBMITTED", "HIRED")).toBe(false);
    expect(canTransitionApplication("OFFERED", "HIRED")).toBe(true);
    expect(canTransitionApplication("REJECTED", "SUBMITTED")).toBe(false);
    expect(canTransitionApplication("SHORTLISTED", "UNDER_REVIEW")).toBe(true);
  });
});

describe("sensitive content + audit + tokens (B06)", () => {
  it("protected-attribute screening/tag text is rejected", () => {
    expect(containsProtectedTerm("What is your age?")).toBe("age");
    expect(containsProtectedTerm("Are you married? marital status")).toBeTruthy();
    expect(() => assertJobRelatedText("What is your religion?", "Screening question")).toThrow();
    expect(() => assertJobRelatedText("Are you authorized to work in India?", "Screening question")).not.toThrow();
    expect(() => assertJobRelatedText("Strong React portfolio", "Tag")).not.toThrow();
    // Word-boundary: "manager" must not trip "age".
    expect(containsProtectedTerm("Hiring manager review")).toBeNull();
  });
  it("audit metadata strips secrets/PII keys and bounds values", () => {
    const out = sanitizeAuditMetadata({
      action: "x", password: "p", tokenHash: "t", phone: "123",
      resumeBytes: "b", count: 3, long: "y".repeat(500),
    })!;
    expect(out.password).toBeUndefined();
    expect(out.tokenHash).toBeUndefined();
    expect(out.phone).toBeUndefined();
    expect(out.count).toBe(3);
    expect((out.long as string).length).toBe(300);
  });
  it("invitation tokens are random and only hashes compare", () => {
    const a = newInvitationToken();
    const b = newInvitationToken();
    expect(a.token).not.toBe(b.token);
    expect(a.tokenHash).toBe(hashInvitationToken(a.token));
    expect(a.tokenHash).not.toContain(a.token);
    expect(a.tokenHash).toHaveLength(64);
  });
  it("viewer-limited candidate DTO hides email", () => {
    const app = {
      id: "a1", status: "SUBMITTED", fullName: "Priya", email: "p@example.com",
      submittedAt: new Date(), updatedAt: new Date(), version: 2,
      stageEnteredAt: null, assignedToId: null, currentStage: null,
      assignedTo: null, tags: [], evidenceSelections: [], documents: [],
    };
    expect(candidateSummaryDto(app, { limitedViewer: true }).email).toBeNull();
    expect(candidateSummaryDto(app).email).toBe("p@example.com");
    expect(candidateSummaryDto(app).stageKey).toBe("applied");
  });
});
