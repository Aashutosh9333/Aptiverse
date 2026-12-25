import { test, expect, type Page } from "@playwright/test";

// B03 P17/P11 e2e: API fulfilled at network layer (B01/B02 pattern) so real
// TanStack wiring/states/responsive/dark are exercised deterministically;
// live API behaviour is covered by tests/integration/b03-reviews.test.ts.

const queueItem = {
  id: "req-1",
  reviewRequestId: "req-1",
  submissionId: "SUB-9001",
  domain: "contribution",
  title: "Implement Reusable Course Progress Component",
  kind: "Open Source Contribution",
  level: "Beginner",
  version: "v1",
  revisionN: 1,
  tech: ["React", "TypeScript"],
  contributor: { id: "contributor-1", name: "Alex Morgan" },
  status: "PENDING",
  outcome: null,
  resubmission: false,
  waitingSince: new Date(Date.now() - 5 * 3_600_000).toISOString(),
  dueAt: new Date(Date.now() + 43 * 3_600_000).toISOString(),
  overdue: false,
  assignment: null,
  reviewerName: null,
  expertiseMatch: { matched: ["React"], score: 50 },
  evidenceId: null,
};

const summary = {
  counts: {
    pending: 1, unassigned: 1, assignedToMe: 0, inReview: 0,
    resubmissions: 0, completed: 2, overdue: 0,
  },
  workload: {
    available: true, capacity: 5, expertise: ["React"],
    myActive: 0, remaining: 5, canClaim: true,
  },
};

const analytics = {
  pending: 0, inProgress: 0, completed: 2, completedThisMonth: 2,
  outcomes: { ACCEPTED: 1, CHANGES_REQUESTED: 1 },
  turnaround: { avgHours: 12.5, samples: 2, note: "measured" },
  last7Days: Array.from({ length: 7 }, (_, i) => ({
    date: new Date(Date.now() - (6 - i) * 86_400_000).toISOString().slice(0, 10),
    completed: i === 6 ? 1 : 0,
  })),
  workload: summary.workload,
};

async function mockReviewer(page: Page, role = "reviewer") {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ json: { user: { id: "rev-1", name: "Sarah Chen", role } } }),
  );
  await page.route("**/api/v1/reviews/queue/summary", (route) =>
    route.fulfill({ json: summary }),
  );
  await page.route("**/api/v1/reviews/me/analytics", (route) =>
    route.fulfill({ json: analytics }),
  );
  await page.route("**/api/v1/reviews/me/activity**", (route) =>
    route.fulfill({ json: { items: [], meta: { total: 0, page: 1, limit: 5, hasMore: false } } }),
  );
  await page.route("**/api/v1/reviews/me/preferences", (route) =>
    route.fulfill({ json: { item: summary.workload } }),
  );
  await page.route(/\/api\/v1\/reviews\/(queue|assigned|completed)\?/, (route) =>
    route.fulfill({
      json: {
        items: [queueItem],
        meta: { total: 1, page: 1, limit: 10, hasMore: false },
      },
    }),
  );
}

test("A: P17 guest sees labelled sign-in state, no sample queue", async ({ page }) => {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ status: 401, json: { error: "UNAUTHORIZED" } }),
  );
  await page.goto("/reviews");
  await expect(page.getByText(/Sign in with a reviewer account/i)).toBeVisible();
  await expect(page.getByText("Sarah Chen")).toHaveCount(0);
  await expect(page.getByText("All Pending (24)")).toHaveCount(0);
});

test("B: P17 learner sees permission-denied state", async ({ page }) => {
  await mockReviewer(page, "learner");
  await page.goto("/reviews");
  await expect(page.getByText(/Reviewer access required/i)).toBeVisible();
});

test("C: P17 reviewer sees real queue rows, counts and workload", async ({ page }) => {
  await mockReviewer(page);
  await page.goto("/reviews");
  await expect(
    page.getByText("Implement Reusable Course Progress Component").first(),
  ).toBeVisible();
  await expect(page.getByText(/All Pending \(1\)/)).toBeVisible();
  await expect(page.getByText(/Matches your expertise/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Claim Review" }).first()).toBeVisible();
  await expect(page.getByText("38")).toHaveCount(0);
});

function detailBody(decided = false) {
  const criteria = Array.from({ length: 10 }, (_, i) => ({
    id: `rubric-contribution-v1-ac-${String(i + 1).padStart(2, "0")}`,
    key: `ac-${String(i + 1).padStart(2, "0")}`,
    title: `Criterion ${i + 1}`,
    description: `Required criterion ${i + 1}`,
    required: true,
    weight: 1,
    maxScore: 1,
    feedbackRequired: true,
    position: i + 1,
    result: decided ? { id: `r${i}`, score: 1, passed: true, feedback: null } : null,
  }));
  return {
    item: {
      ...queueItem,
      status: decided ? "DECIDED" : "IN_REVIEW",
      outcome: decided ? "ACCEPTED" : null,
      assignment: { id: "asg-1", reviewerName: "Sarah Chen", mine: true },
      reviewerName: "Sarah Chen",
      evidenceId: decided ? "EVD-9001" : null,
      subject: {
        taskId: "APT-104", projectId: null, projectSlug: null,
        contributorHref: "/submissions/sub-9001",
      },
      submission: { id: "SUB-9001", status: decided ? "accepted" : "under-review", criteria: Array(10).fill(decided), contributorId: "contributor-1" },
      revision: {
        id: "rev-row-1", n: 1,
        prUrl: "https://github.com/example/repo/pull/1",
        repositoryUrl: null, deploymentUrl: null, readmeUrl: null,
        summary: "Implemented the component with tests.",
        artifacts: "Vitest suite", acSelf: 9,
        createdAt: new Date().toISOString(),
      },
      revisions: [],
      rubric: { title: "Open Source Contribution Rubric", version: 1, passThreshold: 100, criteria },
      score: {
        totalScore: decided ? 100 : 0,
        criteriaPassed: decided ? 10 : 0,
        criteriaTotal: 10,
        missingRequired: decided ? [] : criteria.map((c) => c.id),
        failedRequired: [],
        allRequiredPassed: decided,
      },
      review: {
        id: "review-1", status: decided ? "FINALIZED" : "DRAFT",
        summary: "", outcome: decided ? "ACCEPTED" : null,
        totalScore: decided ? 100 : null, version: 1, mine: true,
      },
      decision: decided
        ? {
            outcome: "ACCEPTED", reason: "Verified", totalScore: 100,
            criteriaPassed: 10, criteriaTotal: 10,
            decidedAt: new Date().toISOString(),
          }
        : null,
      feedback: [],
      history: [
        { id: "h1", type: "REQUESTED", actorName: "Alex Morgan", createdAt: new Date().toISOString() },
        { id: "h2", type: "CLAIMED", actorName: "Sarah Chen", createdAt: new Date().toISOString() },
      ],
      eligibility: {
        isContributor: false, isReviewer: true, assignedToMe: true,
        canClaim: false, canDecide: !decided,
      },
    },
  };
}

test("D: P11 workspace shows real rubric, summary and decision panel", async ({ page }) => {
  await mockReviewer(page);
  await page.route(/\/api\/v1\/reviews\/sub-9001/i, (route) =>
    route.fulfill({ json: detailBody(false) }),
  );
  await page.goto("/reviews/sub-9001");
  await expect(page.getByText("Implement Reusable Course Progress Component").first()).toBeVisible();
  await expect(page.getByText(/AC-01 · Criterion 1/)).toBeVisible();
  await expect(page.getByText("Implemented the component with tests.")).toBeVisible();
  await expect(page.getByText(/Technical Review Decision/)).toBeVisible();
  await expect(page.getByText(/CourseProgress\.tsx/)).toHaveCount(0);
});

test("E: P11 decided review is immutable with evidence link", async ({ page }) => {
  await mockReviewer(page);
  await page.route(/\/api\/v1\/reviews\/sub-9001/i, (route) =>
    route.fulfill({ json: detailBody(true) }),
  );
  await page.goto("/reviews/sub-9001");
  await expect(page.getByText(/Decision recorded: ACCEPTED/)).toBeVisible();
  await expect(page.getByText(/Finalized reviews are immutable/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Evidence EVD-9001/ })).toBeVisible();
});

test("F: P17/P11 responsive + dark without horizontal overflow", async ({ page }) => {
  await mockReviewer(page);
  await page.route(/\/api\/v1\/reviews\/sub-9001/i, (route) =>
    route.fulfill({ json: detailBody(false) }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const path of ["/reviews", "/reviews/sub-9001"]) {
    await page.goto(path);
    await page.waitForTimeout(600);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }
});
