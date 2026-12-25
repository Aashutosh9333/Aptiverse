import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  Client,
  disconnectPrisma,
  prisma,
  registerUser,
} from "./helpers";

// Full contribution workflow: claim → revision → review decision →
// evidence exactly once, plus self-review and evidence-visibility rules.
// The reviewer role is promoted directly in the test DB (there is no
// public API for it by design — role is not user-settable).

const ALL_TRUE = Array(10).fill(true) as boolean[];
const NINE_TRUE = [...Array(9).fill(true), false] as boolean[];
const ALL_FALSE = Array(10).fill(false) as boolean[];

describe("contribution workflow", () => {
  let learner: Client;
  let bystander: Client;
  let reviewer: Client;
  let submissionId: string;
  let evidenceId: string;

  beforeAll(async () => {
    learner = (await registerUser("contributor")).client;
    bystander = (await registerUser("bystander")).client;
    const reviewerUser = await registerUser("reviewer");
    reviewer = reviewerUser.client;
    await prisma().user.update({
      where: { id: reviewerUser.userId },
      data: { role: "reviewer" },
    });
    // Role must be visible through the session on the next request.
    const me = await reviewer.get("/api/v1/users/me");
    expect(me.body.user.role).toBe("reviewer");
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it("claim creates a submission; duplicate claim is 409", async () => {
    const claim = await learner.post("/api/v1/tasks/APT-104/claim");
    expect(claim.status).toBe(201);
    submissionId = claim.body.item.id;
    expect(submissionId).toBeTruthy();
    expect(claim.body.item.status).toBe("claimed");

    const duplicate = await learner.post("/api/v1/tasks/APT-104/claim");
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toBe("ALREADY_CLAIMED");
    expect(duplicate.body.submissionId).toBe(submissionId);
  });

  it("revision requires a GitHub PR URL; valid revision submits", async () => {
    const invalid = await learner.post(
      `/api/v1/submissions/${submissionId}/revisions`,
      {
        prUrl: "https://example.com/not-a-pr",
        summary: "Implemented the component with tests.",
        acSelf: 8,
      },
    );
    expect(invalid.status).toBe(422);
    expect(invalid.body.error).toBe("INVALID_REVISION");

    const ok = await learner.post(
      `/api/v1/submissions/${submissionId}/revisions`,
      {
        prUrl: "https://github.com/aptiverse/itest/pull/1",
        summary: "Implemented the component with tests.",
        acSelf: 8,
      },
    );
    expect(ok.status).toBe(201);
    expect(ok.body.item.n).toBe(1);
  });

  it("learner cannot make a review decision (403 REVIEWER_ONLY)", async () => {
    const res = await bystander.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE },
    );
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("REVIEWER_ONLY");
  });

  it("changes-requested requires feedback, then succeeds", async () => {
    const noFeedback = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "changes-requested", criteria: ALL_FALSE },
    );
    expect(noFeedback.status).toBe(422);
    expect(noFeedback.body.error).toBe("FEEDBACK_REQUIRED");

    const ok = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      {
        decision: "changes-requested",
        criteria: ALL_FALSE,
        feedback: "Add ARIA progressbar semantics and a test.",
      },
    );
    expect(ok.status).toBe(200);
    expect(ok.body.decision).toBe("changes-requested");
  });

  it("contributor resubmits after changes-requested", async () => {
    const res = await learner.post(
      `/api/v1/submissions/${submissionId}/revisions`,
      {
        prUrl: "https://github.com/aptiverse/itest/pull/2",
        summary: "Added ARIA semantics and tests per feedback.",
        acSelf: 10,
      },
    );
    expect(res.status).toBe(201);
    expect(res.body.item.n).toBe(2);
  });

  it("accept requires 10/10 criteria", async () => {
    const res = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "accepted", criteria: NINE_TRUE },
    );
    expect(res.status).toBe(422);
    expect(res.body.error).toBe("CRITERIA_INCOMPLETE");
  });

  it("accept 10/10 issues evidence exactly once; second accept is 409", async () => {
    const ok = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE, feedback: "Great work." },
    );
    expect(ok.status).toBe(200);
    expect(ok.body.decision).toBe("accepted");
    evidenceId = ok.body.evidenceId;
    expect(evidenceId).toBeTruthy();

    const again = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE },
    );
    expect(again.status).toBe(409);
    expect(again.body.error).toBe("ALREADY_ACCEPTED");

    // Duplicate evidence is impossible at the DB level too.
    const count = await prisma().skillEvidence.count({
      where: { submissionId },
    });
    expect(count).toBe(1);
  });

  it("contributor is notified of review decisions", async () => {
    const res = await learner.get("/api/v1/notifications");
    expect(res.status).toBe(200);
    const texts = res.body.items.map((n: { text: string }) => n.text);
    expect(texts.some((t) => t.includes(submissionId))).toBe(true);
    expect(texts.some((t) => t.includes("accepted"))).toBe(true);

    const readAll = await learner.post("/api/v1/notifications/read-all");
    expect(readAll.status).toBe(200);
  });

  it("evidence visibility: private 403 cross-user, public ok, revoke 403", async () => {
    const owner = await learner.get(`/api/v1/evidence/${evidenceId}`);
    expect(owner.status).toBe(200);
    expect(owner.body.item.visibility).toBe("Private");

    const crossPrivate = await bystander.get(
      `/api/v1/evidence/${evidenceId}`,
    );
    expect(crossPrivate.status).toBe(403);

    const publish = await learner.patch(
      `/api/v1/evidence/${evidenceId}/visibility`,
      { visibility: "Public", inPortfolio: true },
    );
    expect(publish.status).toBe(200);
    expect(publish.body.item.visibility).toBe("Public");

    const crossPublic = await bystander.get(`/api/v1/evidence/${evidenceId}`);
    expect(crossPublic.status).toBe(200);

    const revoke = await learner.post(`/api/v1/evidence/${evidenceId}/revoke`);
    expect(revoke.status).toBe(200);
    expect(revoke.body.item.visibility).toBe("Private");
    expect(revoke.body.item.shareRevoked).toBe(true);

    const crossRevoked = await bystander.get(
      `/api/v1/evidence/${evidenceId}`,
    );
    expect(crossRevoked.status).toBe(403);
  });

  it("users/me/state includes the accepted submission + evidence", async () => {
    const state = await learner.get("/api/v1/users/me/state");
    expect(state.status).toBe(200);
    const sub = state.body.submissions.find(
      (s: { id: string }) => s.id === submissionId,
    );
    expect(sub).toBeTruthy();
    expect(sub.status).toBe("accepted");
    expect(sub.evidence?.id).toBe(evidenceId);
    expect(state.body.notifications.length).toBeGreaterThanOrEqual(1);
  });

  it("self-review is forbidden even for reviewers", async () => {
    const claim = await reviewer.post("/api/v1/tasks/APT-108/claim");
    expect(claim.status).toBe(201);
    const ownSubmissionId = claim.body.item.id;

    const revision = await reviewer.post(
      `/api/v1/submissions/${ownSubmissionId}/revisions`,
      {
        prUrl: "https://github.com/aptiverse/itest/pull/3",
        summary: "Reviewer submitting their own work.",
        acSelf: 10,
      },
    );
    expect(revision.status).toBe(201);

    const decision = await reviewer.post(
      `/api/v1/reviews/${ownSubmissionId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE },
    );
    expect(decision.status).toBe(403);
    expect(decision.body.error).toBe("SELF_REVIEW_FORBIDDEN");
  });
});
