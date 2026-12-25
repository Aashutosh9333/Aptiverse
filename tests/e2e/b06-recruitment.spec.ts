import { test, expect, type Page } from "@playwright/test";

// B06 P23/P24/P25 + P22 offer sync e2e: API fulfilled at network layer
// (B01–B05 pattern); live API behaviour is covered by
// tests/integration/b06-recruitment.test.ts against real PostgreSQL.

const PERMISSIONS = [
  "org.manage", "org.transfer", "members.manage", "jobs.create",
  "jobs.publish", "jobs.edit", "team.manage", "candidates.review",
  "pipeline.move", "evaluations.submit", "interviews.schedule",
  "offers.create", "offers.approve", "hiring.confirm", "analytics.view",
  "documents.view", "notes.manage", "export",
].map((permission) => ({ permission, grant: "yes" }));

const org = {
  id: "org-1", slug: "acme", name: "Acme Engineering", description: "We build.",
  industry: "Software", sizeLabel: "11-50", headquarters: "Pune",
  websiteUrl: null, verification: "unverified", verified: false,
  isDemo: false, demoLabel: null, role: "owner", status: "active",
  permissions: PERMISSIONS,
};
const job = {
  id: "job-1", slug: "frontend", title: "Frontend Developer",
  category: "Engineering", department: "Engineering",
  description: "Build React interfaces.", responsibilities: [], requirements: [],
  benefits: [], employmentType: "full-time", workplaceType: "hybrid",
  location: "Pune", experience: { minYears: 0, maxYears: 2 },
  salary: { min: 600000, max: 1000000, currency: "INR", period: "year", visible: true },
  status: "PUBLISHED", availability: "published", positions: 2,
  publishedAt: "2026-12-24T00:00:00.000Z", deadlineAt: null,
  isDemo: false, demoLabel: null, version: 1,
  organization: { id: "org-1", name: "Acme Engineering", slug: "acme", isDemo: false },
  skills: { required: ["React"], preferred: [] },
  applicationCount: 1, awaitingReview: 1, hiredCount: 0, screeningQuestions: [],
};
const candidate = {
  id: "app-1", status: "SUBMITTED", stageKey: "applied", stageLabel: "Applied",
  candidateName: "Priya Candidate", email: "priya@example.com",
  submittedAt: "2026-12-24T00:00:00.000Z", stageEnteredAt: "2026-12-24T00:00:00.000Z",
  version: 2, assignedTo: null, tags: [], evidenceCount: 1, documentCount: 1,
  href: "/hire/applications/app-1", jobId: "job-1", jobTitle: "Frontend Developer",
};
const metrics = {
  range: "30d", activeJobs: 1, draftJobs: 0, totalJobs: 1,
  totalApplications: 1, awaitingReview: 1, shortlisted: 0,
  interviewsScheduled: 0, activeOffers: 0, hired: 0, rejected: 0, withdrawn: 0,
  rejectionRate: { numerator: 0, denominator: 1, percent: 0 },
  offerAcceptance: { numerator: 0, denominator: 0, percent: null },
  medianTimeToHireDays: null,
  stageCounts: [{ stageKey: "applied", label: "Applied", count: 1 }],
  conversions: [{ stageKey: "applied", label: "Applied", reached: 1, fromPrevious: null }],
  weekly: [{ weekStart: "2026-12-21", submitted: 1 }],
  definitions: { totalApplications: "Submitted applications in range." },
  evaluations: { draft: 0, submitted: 0 },
  interviewFeedback: { draft: 0, submitted: 0 },
};
const STAGES = [
  ["applied", "Applied"], ["screening", "Screening"],
  ["shortlisted", "Shortlisted"], ["technical_assessment", "Technical Assessment"],
  ["technical_interview", "Technical Interview"], ["hr_interview", "HR Interview"],
  ["offer", "Offer"], ["hired", "Hired"], ["rejected", "Rejected"],
  ["withdrawn", "Withdrawn"],
] as const;
const detail = {
  ...candidate, limited: false, canViewDocuments: true,
  job: { id: "job-1", title: "Frontend Developer", organizationId: "org-1", status: "PUBLISHED", positions: 2 },
  candidate: {
    fullName: "Priya Candidate", email: "priya@example.com", phone: "",
    location: "Pune", coverLetter: "I build accessible React apps.",
    links: null, includePortfolio: true,
  },
  snapshot: {
    createdAt: "2026-12-24T00:00:00.000Z",
    data: {
      submittedAt: "2026-12-24T00:00:00.000Z",
      candidate: { fullName: "Priya Candidate", email: "priya@example.com", phone: "", location: "Pune", coverLetter: "I build accessible React apps.", links: null },
      profile: { handle: "priya", headline: "Frontend Developer", summary: "React specialist.", location: "Pune" },
      portfolioIncluded: true, portfolioStatus: "published", projects: [],
      note: "Snapshot of explicitly shared material.",
    },
  },
  currentProfile: {
    profile: { handle: "priya", headline: "Frontend Developer", summary: "React specialist.", location: "Pune", visibility: "public" },
    portfolioStatus: "published",
    note: "Current profile/portfolio state; compare with the immutable submission snapshot.",
  },
  answers: [{ id: "a1", prompt: "Available in 30 days?", type: "yes_no", value: "yes" }],
  documents: [{
    id: "doc-1", kind: "resume", fileName: "priya-resume.pdf",
    mimeType: "application/pdf", sizeBytes: 20480,
    createdAt: "2026-12-24T00:00:00.000Z", canDownload: true,
  }],
  evidenceSelections: [{
    id: "sel-1", kind: "evidence", evidenceId: "ev-1", projectEnrollmentId: null,
    snapshotData: { criteriaPassed: 3, criteriaTotal: 4 },
    live: { shareRevoked: false, visibility: "public", criteriaPassed: 3, criteriaTotal: 4, validity: "review-backed" },
  }],
  stageHistory: [{ id: "h1", fromStageKey: null, toStageKey: "applied", createdAt: "2026-12-24T00:00:00.000Z" }],
  statusHistory: [{ id: "s1", fromStatus: "DRAFT", toStatus: "SUBMITTED", createdAt: "2026-12-24T00:00:00.000Z" }],
  notes: [], evaluations: [], interviews: [], offers: [], informationRequests: [],
};

async function mockApi(page: Page, opts: { signedIn?: boolean } = {}) {
  const moves: unknown[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (!opts.signedIn && (path.startsWith("/api/v1/me/") || path.startsWith("/api/v1/organizations")))
      return json({ success: false, error: "UNAUTHORIZED", message: "Sign in" }, 401);
    if (path === "/api/v1/me/organizations") return json({ items: [org] });
    if (path === "/api/v1/organizations/org-1/dashboard")
      return json({ item: { role: "owner", metrics, jobs: [job], recentApplications: [candidate], upcomingInterviews: [], activity: [] } });
    if (path === "/api/v1/organizations/org-1/jobs")
      return json({ items: [job], meta: { total: 1 } });
    if (path === "/api/v1/organizations/org-1/jobs/job-1/pipeline")
      return json({ item: {
        job: { id: "job-1", title: "Frontend Developer", status: "PUBLISHED", positions: 2 },
        role: "owner", skillFilterNote: null,
        columns: STAGES.map(([key, label]) => ({
          stage: { id: `stage-${key}`, key, label, kind: key === "rejected" || key === "withdrawn" || key === "hired" ? "terminal" : "active", candidateLabel: label },
          total: key === "applied" ? 1 : 0,
          candidates: key === "applied" ? [candidate] : [],
        })),
      } });
    if (path === "/api/v1/organizations/org-1/jobs/job-1/candidates")
      return json({ items: [candidate], meta: { total: 1, page: 1, pageCount: 1 } });
    if (path === "/api/v1/organizations/org-1/jobs/job-1/team")
      return json({ items: [] });
    if (path === "/api/v1/organizations/org-1/tags") return json({ items: [] });
    if (path === "/api/v1/organizations/org-1/applications/app-1" && method === "GET")
      return json({ item: detail });
    if (path === "/api/v1/organizations/org-1/applications/app-1/move") {
      moves.push(route.request().postDataJSON());
      return json({ item: { ...candidate, stageKey: "screening", stageLabel: "Screening", status: "UNDER_REVIEW" } });
    }
    if (path === "/api/v1/organizations/org-1/jobs/job-1/evaluation-criteria")
      return json({ items: [{ id: "crit-1", name: "Technical skills", description: "Depth", weight: 2, maxScore: 5 }] });
    if (path === "/api/v1/organizations/org-1/members")
      return json({ items: [{ id: "m1", userId: "u1", name: "Owner One", email: "owner@example.com", role: "owner", status: "active", createdAt: "2026-12-24T00:00:00.000Z" }] });
    if (path === "/api/v1/me/applications")
      return json({ items: [], meta: { total: 0, page: 1, limit: 20, pageCount: 1, hasMore: false } });
    if (path === "/api/v1/me/application-analytics")
      return json({ item: { active: 1, drafts: 0, upcomingInterviews: 0, offers: 1, closed: 0, responseRate: null, responseRateNote: "", weekly: [] } });
    if (path === "/api/v1/me/interviews") return json({ items: [] });
    if (path === "/api/v1/me/offers")
      return json({ items: [{
        id: "offer-1", applicationId: "app-1", jobId: "job-1", status: "sent",
        currentRevision: 1, sentAt: "2026-12-24T00:00:00.000Z",
        expiresAt: "2027-01-15T00:00:00.000Z", candidateName: "Priya Candidate",
        jobTitle: "Frontend Developer", organizationName: "Acme Engineering",
        current: { revisionNumber: 1, title: "Frontend Developer", employmentType: "full-time", location: "Pune", compensationAmount: 900000, currency: "INR", compensationPeriod: "year", startDate: null, terms: "Standard terms." },
        revisions: [{ revisionNumber: 1, status: "sent", createdAt: "2026-12-24T00:00:00.000Z" }],
        note: "Not an e-signature.",
      }] });
    if (path === "/api/v1/me/information-requests")
      return json({ items: [{
        id: "info-1", message: "Please share your notice period.", status: "pending",
        response: null, createdAt: "2026-12-24T00:00:00.000Z",
        application: { id: "app-1", job: { title: "Frontend Developer", organization: { name: "Acme Engineering" } } },
      }] });
    return json({ items: [] });
  });
  return { moves };
}

test("P23 guest sees sign-in state, no sample hiring data", async ({ page }) => {
  await mockApi(page);
  await page.goto("/hire");
  await expect(page.getByText(/Sign in to access the hiring workspace/)).toBeVisible();
  await expect(page.getByText(/Acme Engineering|Priya Candidate/)).toHaveCount(0);
});

test("P23 signed-in dashboard shows real org, metrics and jobs", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/hire");
  await expect(page.getByRole("heading", { name: "Hiring Workspace" })).toBeVisible();
  await expect(page.getByText(/Acme Engineering/).first()).toBeVisible();
  await expect(page.getByText("Active Jobs")).toBeVisible();
  await expect(page.getByText("Frontend Developer").first()).toBeVisible();
  await expect(page.getByText("Priya Candidate").first()).toBeVisible();
  await expect(page.getByText(/Sample data/)).toHaveCount(0);
});

test("P24 pipeline board shows stage counts and accessible move persists", async ({ page }) => {
  const { moves } = await mockApi(page, { signedIn: true });
  await page.goto("/hire/jobs/job-1?org=org-1");
  await expect(page.getByRole("heading", { name: "Frontend Developer" })).toBeVisible();
  await expect(page.getByText("Total Candidates")).toBeVisible();
  await expect(page.getByText("Priya Candidate").first()).toBeVisible();
  await page.getByLabel("Move Priya Candidate to stage").selectOption("screening");
  await expect(page.getByText(/Moved Priya Candidate to Screening/)).toBeVisible();
  expect(moves).toEqual([{ toStageKey: "screening", version: 2 }]);
});

test("P25 candidate review shows snapshot, resume, evidence and scorecard", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/hire/applications/app-1?org=org-1");
  await expect(page.getByRole("heading", { name: "Priya Candidate" })).toBeVisible();
  await expect(page.getByText("Application Snapshot (at submission)")).toBeVisible();
  await expect(page.getByText(/I build accessible React apps/)).toBeVisible();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(page.getByText("priya-resume.pdf")).toBeVisible();
  await expect(page.getByRole("button", { name: "Preview PDF" })).toBeVisible();
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(page.getByText(/criteria 3\/4 at submission/)).toBeVisible();
  await page.getByRole("button", { name: "Scorecards", exact: true }).click();
  await expect(page.getByText(/never auto-moves/)).toBeVisible();
  await expect(page.getByLabel("Score for Technical skills")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reject Candidate" })).toBeVisible();
});

test("P22 offers and information requests sync for candidate", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/applications");
  await expect(page.getByRole("heading", { name: "Offers", exact: true })).toBeVisible();
  await expect(page.getByText(/₹9 LPA/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Accept offer" })).toBeVisible();
  await expect(page.getByText(/Acceptance is not hiring/)).toBeVisible();
  await expect(page.getByText("Please share your notice period.")).toBeVisible();
});

test("P23/P24/P25 mobile + dark mode have no horizontal page overflow", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const path of ["/hire", "/hire/jobs/job-1?org=org-1", "/hire/applications/app-1?org=org-1"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(1);
  }
});
