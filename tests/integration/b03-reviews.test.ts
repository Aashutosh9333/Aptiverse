import { beforeAll, describe, expect, it } from "vitest";
import { Client, prisma, registerUser } from "./helpers";

// B03: unified review engine — queue, atomic claim, assignment lifecycle,
// versioned rubrics, private drafts, exactly-once decision/evidence,
// revision cycles, project adapter, analytics. Real API + test DB.

const ALL_TRUE = Array(10).fill(true) as boolean[];
const ALL_FALSE = Array(10).fill(false) as boolean[];
const stamp = Date.now().toString(36);

async function makeReviewer(label: string, role = "reviewer") {
  const user = await registerUser(label);
  await prisma().user.update({ where: { id: user.userId }, data: { role } });
  return user;
}

async function submitContribution(
  client: Client,
  taskId: string,
  summary = "Implemented the task with tests and accessibility checks.",
) {
  const claim = await client.post(`/api/v1/tasks/${taskId}/claim`);
  expect([201, 409]).toContain(claim.status);
  const submissionId =
    claim.body.item?.id ?? claim.body.submissionId ?? claim.body.details?.submissionId;
  const revision = await client.post(
    `/api/v1/submissions/${submissionId}/revisions`,
    {
      prUrl: `https://github.com/b03-${stamp}/repo/pull/1`,
      summary,
      artifacts: "Vitest suite attached",
      acSelf: 9,
    },
  );
  expect(revision.status).toBe(201);
  return submissionId as string;
}

describe("B03 unified review engine", () => {
  let contributor: Client;
  let learner: Client;
  let reviewer1: Client;
  let reviewer2: Client;
  let admin: Client;
  let reviewer1Id: string;
  let reviewer2Id: string;
  let submissionId: string;
  let requestId: string;

  beforeAll(async () => {
    contributor = (await registerUser("b03-contributor")).client;
    learner = (await registerUser("b03-learner")).client;
    const r1 = await makeReviewer("b03-reviewer1");
    reviewer1 = r1.client;
    reviewer1Id = r1.userId;
    const r2 = await makeReviewer("b03-reviewer2");
    reviewer2 = r2.client;
    reviewer2Id = r2.userId;
    admin = (await makeReviewer("b03-admin", "admin")).client;
  });

  it("A: queue is reviewer-only; guests 401, learners 403", async () => {
    expect((await new Client().get("/api/v1/reviews/queue")).status).toBe(401);
    const denied = await learner.get("/api/v1/reviews/queue");
    expect(denied.status).toBe(403);
    expect(denied.body.error).toBe("REVIEWER_ONLY");
    expect((await learner.get("/api/v1/reviews/queue/summary")).status).toBe(403);
    expect((await learner.get("/api/v1/reviews/me/analytics")).status).toBe(403);
  });

  it("B: a submitted revision opens exactly one PENDING cycle in the queue", async () => {
    submissionId = await submitContribution(contributor, "APT-116");
    const queue = await reviewer1.get(
      `/api/v1/reviews/queue?q=${submissionId}&limit=10`,
    );
    expect(queue.status).toBe(200);
    const item = queue.body.items.find(
      (i: { submissionId: string }) => i.submissionId === submissionId,
    );
    expect(item).toBeTruthy();
    expect(item.status).toBe("PENDING");
    expect(item.domain).toBe("contribution");
    expect(item.assignment).toBeNull();
    requestId = item.reviewRequestId;

    const summary = await reviewer1.get("/api/v1/reviews/queue/summary");
    expect(summary.body.counts.pending).toBeGreaterThanOrEqual(1);
    expect(summary.body.counts.unassigned).toBeGreaterThanOrEqual(1);
    expect(summary.body.workload.capacity).toBeGreaterThanOrEqual(1);

    // Contributor can view own cycle; unrelated learner cannot.
    const own = await contributor.get(`/api/v1/review-requests/${requestId}`);
    expect(own.status).toBe(200);
    expect(own.body.item.rubric.criteria.filter((c: { required: boolean }) => c.required)).toHaveLength(10);
    expect((await learner.get(`/api/v1/review-requests/${requestId}`)).status).toBe(404);

    // Rubrics are readable and versioned.
    const rubrics = await reviewer1.get("/api/v1/review-rubrics");
    expect(rubrics.body.items.map((r: { domain: string }) => r.domain).sort()).toEqual([
      "contribution",
      "project",
    ]);
    const one = await reviewer1.get("/api/v1/review-rubrics/project");
    expect(one.body.item.currentVersion.version).toBe(1);
    expect(one.body.item.currentVersion.passThreshold).toBe(100);
  });

  it("C: self-review is forbidden on claim and decision", async () => {
    const ownSubmission = await submitContribution(reviewer1, "APT-108");
    const detail = await reviewer1.get(`/api/v1/reviews/${ownSubmission}`);
    const claim = await reviewer1.post(
      `/api/v1/review-requests/${detail.body.item.reviewRequestId}/claim`,
    );
    expect(claim.status).toBe(403);
    expect(claim.body.error).toBe("SELF_REVIEW_FORBIDDEN");
    const decide = await reviewer1.post(
      `/api/v1/reviews/${ownSubmission}/decision`,
      { decision: "accepted", criteria: ALL_TRUE },
    );
    expect(decide.status).toBe(403);
    expect(decide.body.error).toBe("SELF_REVIEW_FORBIDDEN");
  });

  it("D: concurrent claims produce exactly one active assignment", async () => {
    const [a, b] = await Promise.all([
      reviewer1.post(`/api/v1/review-requests/${requestId}/claim`),
      reviewer2.post(`/api/v1/review-requests/${requestId}/claim`),
    ]);
    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([200, 409]);
    const active = await prisma().reviewAssignment.count({
      where: { reviewRequestId: requestId, status: "ACTIVE" },
    });
    expect(active).toBe(1);
    const winnerIsR1 = a.status === 200;
    const winner = winnerIsR1 ? reviewer1 : reviewer2;
    const loser = winnerIsR1 ? reviewer2 : reviewer1;

    // Assigned list is mine-only; loser cannot decide.
    const assigned = await winner.get("/api/v1/reviews/assigned?limit=50");
    expect(
      assigned.body.items.some(
        (i: { reviewRequestId: string }) => i.reviewRequestId === requestId,
      ),
    ).toBe(true);
    const loserAssigned = await loser.get("/api/v1/reviews/assigned?limit=50");
    expect(
      loserAssigned.body.items.some(
        (i: { reviewRequestId: string }) => i.reviewRequestId === requestId,
      ),
    ).toBe(false);
    const loserDecide = await loser.post(`/api/v1/reviews/${requestId}/decision`, {
      decision: "accepted",
      criteria: ALL_TRUE,
    });
    expect(loserDecide.status).toBe(409);
    expect(loserDecide.body.error).toBe("ASSIGNED_TO_OTHER");

    // Reassign atomically to the other reviewer, then back via admin assign path checks.
    const detail = await winner.get(`/api/v1/reviews/${requestId}`);
    const assignmentId = detail.body.item.assignment.id;
    const start = await winner.post(`/api/v1/review-assignments/${assignmentId}/start`);
    expect(start.status).toBe(200);
    expect(start.body.item.status).toBe("IN_REVIEW");
    const reassign = await winner.post(
      `/api/v1/review-assignments/${assignmentId}/reassign`,
      {
        reviewerId: winnerIsR1 ? reviewer2Id : reviewer1Id,
        reason: "Handing over for a second opinion.",
      },
    );
    expect(reassign.status).toBe(200);
    expect(
      await prisma().reviewAssignment.count({
        where: { reviewRequestId: requestId, status: "ACTIVE" },
      }),
    ).toBe(1);
    // Release returns it to PENDING; manual assign by admin works.
    const released = await loser.post(`/api/v1/review-requests/${requestId}/release`, {});
    expect(released.status).toBe(200);
    expect(released.body.item.status).toBe("PENDING");
    const manual = await admin.post(`/api/v1/review-requests/${requestId}/assign`, {
      reviewerId: reviewer1Id,
      reason: "Balancing the queue.",
    });
    expect(manual.status).toBe(200);
    expect(manual.body.item.assignment.reviewerId).toBe(reviewer1Id);
    // Non-admin cannot assign to someone else.
    const forbiddenAssign = await reviewer2.post(
      `/api/v1/review-requests/${requestId}/assign`,
      { reviewerId: reviewer1Id },
    );
    expect(forbiddenAssign.status).toBe(403);
  });

  it("E: drafts are private, versioned, and criteria persist", async () => {
    const detail = await reviewer1.get(`/api/v1/reviews/${requestId}`);
    const version = detail.body.item.review.version as number;
    const criterion = detail.body.item.rubric.criteria[0];

    const stale = await reviewer1.patch(`/api/v1/reviews/${requestId}/draft`, {
      summary: "stale write",
      expectedVersion: version + 99,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error).toBe("DRAFT_CONFLICT");

    const put = await reviewer1.put(
      `/api/v1/reviews/${requestId}/criteria/${criterion.id}`,
      { score: 0, feedback: "Keyboard focus is not visible.", expectedVersion: version },
    );
    expect(put.status).toBe(200);
    expect(put.body.item.passed).toBe(false);
    expect(put.body.score.failedRequired).toContain(criterion.id);

    const draftFeedback = await reviewer1.post(`/api/v1/reviews/${requestId}/feedback`, {
      text: "Private draft note: check focus order.",
      category: "Accessibility",
    });
    expect(draftFeedback.status).toBe(201);
    expect(draftFeedback.body.item.visibility).toBe("draft");

    // Contributor must not see draft feedback or draft summary.
    const contributorView = await contributor.get(`/api/v1/reviews/${requestId}`);
    expect(
      contributorView.body.item.feedback.some(
        (f: { visibility: string }) => f.visibility === "draft",
      ),
    ).toBe(false);
    expect(contributorView.body.item.review).toBeNull();

    // Changes-requested without any feedback is rejected once criteria are
    // fully evaluated but no feedback exists anywhere.
    const fresh = await reviewer1.get(`/api/v1/reviews/${requestId}`);
    let v = fresh.body.item.review.version as number;
    for (const c of fresh.body.item.rubric.criteria.filter(
      (x: { required: boolean }) => x.required,
    )) {
      const res = await reviewer1.put(`/api/v1/reviews/${requestId}/criteria/${c.id}`, {
        score: 0,
        expectedVersion: v,
      });
      expect(res.status).toBe(200);
      v = res.body.reviewVersion;
    }
    // Criterion feedback exists (first criterion) so decision is allowed;
    // verify feedback-required on a clean cycle is covered by unit rules +
    // legacy workflow test. Decide changes-requested now.
    const decide = await reviewer1.post(`/api/v1/reviews/${requestId}/decision`, {
      decision: "changes-requested",
      feedback: "Fix keyboard focus visibility and retest.",
    });
    expect(decide.status).toBe(200);
    expect(decide.body.outcome).toBe("CHANGES_REQUESTED");

    // Finalized is immutable; duplicate decision conflicts.
    const again = await reviewer1.post(`/api/v1/reviews/${requestId}/decision`, {
      decision: "accepted",
      criteria: ALL_TRUE,
    });
    expect(again.status).toBe(409);
    const draftAfter = await reviewer1.patch(`/api/v1/reviews/${requestId}/draft`, {
      summary: "too late",
    });
    expect(draftAfter.status).toBe(409);

    // Published feedback + notification + completed list.
    const after = await contributor.get(`/api/v1/reviews/${requestId}`);
    expect(after.body.item.status).toBe("DECIDED");
    expect(
      after.body.item.feedback.some(
        (f: { visibility: string; text: string }) =>
          f.visibility === "published" && f.text.includes("keyboard focus"),
      ),
    ).toBe(true);
    const notifications = await contributor.get("/api/v1/notifications?limit=50");
    expect(
      notifications.body.items.some(
        (n: { type: string }) => n.type === "review_changes-requested",
      ),
    ).toBe(true);
    const completed = await reviewer1.get("/api/v1/reviews/completed?limit=50");
    expect(
      completed.body.items.some(
        (i: { reviewRequestId: string }) => i.reviewRequestId === requestId,
      ),
    ).toBe(true);
  });

  it("F: new revision opens a new cycle; acceptance issues evidence exactly once", async () => {
    const revision = await contributor.post(
      `/api/v1/submissions/${submissionId}/revisions`,
      {
        prUrl: `https://github.com/b03-${stamp}/repo/pull/2`,
        summary: "Fixed keyboard focus visibility and added regression tests.",
        artifacts: "Updated Vitest suite",
        acSelf: 10,
      },
    );
    expect(revision.status).toBe(201);

    const history = await contributor.get(`/api/v1/reviews/${submissionId}/history`);
    expect(history.body.cycles).toHaveLength(2);
    expect(history.body.cycles[0].outcome).toBe("CHANGES_REQUESTED");
    expect(history.body.cycles[1].status).toBe("PENDING");
    const newRequestId = history.body.item.reviewRequestId;
    expect(newRequestId).not.toBe(requestId);

    // Old cycle cannot accept the newer revision.
    const staleAccept = await reviewer1.post(`/api/v1/reviews/${requestId}/decision`, {
      decision: "accepted",
      criteria: ALL_TRUE,
    });
    expect(staleAccept.status).toBe(409);

    // Contributor responds to published feedback.
    const published = history.body.item.feedback.find(
      (f: { visibility: string }) => f.visibility === "published",
    );
    const respond = await contributor.post(
      `/api/v1/review-feedback/${published.id}/response`,
      { response: "Fixed in revision 2 with a regression test." },
    );
    expect(respond.status).toBe(200);

    // Claim + accept with scored criteria.
    expect(
      (await reviewer2.post(`/api/v1/review-requests/${newRequestId}/claim`)).status,
    ).toBe(200);
    const detail = await reviewer2.get(`/api/v1/reviews/${newRequestId}`);
    const criteriaResults = detail.body.item.rubric.criteria
      .filter((c: { required: boolean }) => c.required)
      .map((c: { id: string }) => ({ criterionId: c.id, score: 1 }));
    const accept = await reviewer2.post(`/api/v1/reviews/${newRequestId}/decision`, {
      outcome: "ACCEPTED",
      criteriaResults,
      feedback: "Verified — focus states and tests look good.",
    });
    expect(accept.status).toBe(200);
    expect(accept.body.evidenceId).toMatch(/^EVD-/);
    expect(accept.body.totalScore).toBe(100);

    const duplicate = await reviewer2.post(`/api/v1/reviews/${newRequestId}/decision`, {
      decision: "accepted",
      criteria: ALL_TRUE,
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toBe("ALREADY_ACCEPTED");
    expect(
      await prisma().skillEvidence.count({ where: { submissionId } }),
    ).toBe(1);
    const evidence = await contributor.get(`/api/v1/evidence/${accept.body.evidenceId}`);
    expect(evidence.status).toBe(200);
    expect(evidence.body.item.reviewRequestId).toBe(newRequestId);
    expect(evidence.body.item.criteriaTotal).toBe(10);

    // Analytics + activity are real and own-scoped.
    const analytics = await reviewer2.get("/api/v1/reviews/me/analytics");
    expect(analytics.body.completed).toBeGreaterThanOrEqual(1);
    expect(analytics.body.outcomes.ACCEPTED).toBeGreaterThanOrEqual(1);
    expect(analytics.body.turnaround.samples).toBeGreaterThanOrEqual(1);
    const activity = await reviewer2.get("/api/v1/reviews/me/activity?limit=20");
    expect(
      activity.body.items.some((i: { type: string }) => i.type === "DECIDED"),
    ).toBe(true);
  });

  it("G: capacity, availability, cancel and expiry policies hold", async () => {
    // Capacity 1 + unavailable reviewer cannot claim.
    await reviewer2.patch("/api/v1/reviews/me/preferences", {
      available: false,
      capacity: 1,
      expertise: ["React", "TypeScript"],
    });
    const otherSubmission = await submitContribution(contributor, "APT-120");
    const detail = await reviewer2.get(`/api/v1/reviews/${otherSubmission}`);
    const blocked = await reviewer2.post(
      `/api/v1/review-requests/${detail.body.item.reviewRequestId}/claim`,
    );
    expect(blocked.status).toBe(409);
    expect(blocked.body.error).toBe("REVIEWER_UNAVAILABLE");
    await reviewer2.patch("/api/v1/reviews/me/preferences", { available: true, capacity: 5 });

    // Contributor can cancel an undecided cycle; it leaves the queue.
    const cancel = await contributor.post(
      `/api/v1/review-requests/${detail.body.item.reviewRequestId}/cancel`,
      { reason: "Withdrawing to rework the approach." },
    );
    expect(cancel.status).toBe(200);
    expect(cancel.body.item.status).toBe("CANCELLED");
    const queue = await reviewer1.get(`/api/v1/reviews/queue?q=${otherSubmission}`);
    expect(queue.body.items).toHaveLength(0);

    // Rejection requires a reason and preserves history.
    const rejectSubmission = await submitContribution(learner, "APT-112");
    const rejectDetail = await reviewer1.get(`/api/v1/reviews/${rejectSubmission}`);
    const rejectRequestId = rejectDetail.body.item.reviewRequestId;
    await reviewer1.post(`/api/v1/review-requests/${rejectRequestId}/claim`);
    const noReason = await reviewer1.post(`/api/v1/reviews/${rejectRequestId}/decision`, {
      decision: "rejected",
      criteria: ALL_FALSE,
    });
    expect(noReason.status).toBe(422);
    expect(noReason.body.error).toBe("FEEDBACK_REQUIRED");
    const rejected = await reviewer1.post(`/api/v1/reviews/${rejectRequestId}/decision`, {
      decision: "rejected",
      criteria: ALL_FALSE,
      feedback: "Does not address the task brief; see criteria feedback.",
    });
    expect(rejected.status).toBe(200);
    expect(rejected.body.outcome).toBe("REJECTED");
    expect(
      await prisma().skillEvidence.count({
        where: { submissionId: rejectSubmission },
      }),
    ).toBe(0);
  });

  it("H: project submissions use the same engine via the project adapter", async () => {
    const projectLearner = (await registerUser("b03-project")).client;
    const enroll = await projectLearner.post("/api/v1/projects/portfolio-site/enroll");
    expect([200, 201]).toContain(enroll.status);
    const ws = await projectLearner.get(
      "/api/v1/users/me/projects/portfolio-site/workspace",
    );
    for (const milestone of ws.body.item.milestones) {
      for (const task of milestone.tasks) {
        if (task.required && task.progressStatus !== "completed") {
          await projectLearner.patch(
            `/api/v1/users/me/projects/portfolio-site/tasks/${task.id}`,
            { status: "completed" },
          );
        }
      }
    }
    await projectLearner.post("/api/v1/users/me/projects/portfolio-site/items", {
      kind: "test_case",
      title: "Contact form validates email",
      status: "passed",
    });
    const submit = await projectLearner.post(
      "/api/v1/users/me/projects/portfolio-site/submission/revisions",
      {
        repositoryUrl: `https://github.com/b03-${stamp}/portfolio`,
        deploymentUrl: "https://portfolio.example.com",
        readmeUrl: `https://github.com/b03-${stamp}/portfolio#readme`,
        summary: "Built and deployed my portfolio site end to end.",
      },
    );
    expect(submit.status).toBe(201);
    const projectSubmissionId = submit.body.submission.id as string;
    const queue = await reviewer1.get(
      `/api/v1/reviews/queue?q=${projectSubmissionId}&domain=project`,
    );
    const item = queue.body.items.find(
      (i: { submissionId: string }) => i.submissionId === projectSubmissionId,
    );
    expect(item).toBeTruthy();
    expect(item.domain).toBe("project");
    expect(item.kind).toBe("Project");

    const accept = await reviewer1.post(
      `/api/v1/reviews/${item.reviewRequestId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE, feedback: "Verified project." },
    );
    expect(accept.status).toBe(200);
    expect(accept.body.evidenceId).toMatch(/^EVD-PRJ-/);
    const state = await projectLearner.get(
      "/api/v1/users/me/projects/portfolio-site/submission",
    );
    expect(state.body.progress.verified).toBe(true);
    expect(
      await prisma().skillEvidence.count({
        where: { submissionId: projectSubmissionId },
      }),
    ).toBe(1);
  });
});
