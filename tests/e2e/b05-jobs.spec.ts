import { test, expect, type Page } from "@playwright/test";

// B05 P20/P21/P22 e2e: API fulfilled at network layer (B01–B04 pattern);
// live API behaviour is covered by tests/integration/b05-jobs.test.ts.

const job = {
  id: "job-1", slug: "frontend-demo", title: "Frontend Developer (Demo Vacancy)",
  category: "Engineering", description: "Build React interfaces.",
  responsibilities: ["Ship UI"], requirements: ["JavaScript"], benefits: [],
  employmentType: "full-time", workplaceType: "hybrid", location: "Pune, India",
  experience: { minYears: 0, maxYears: 2 },
  salary: { min: 600000, max: 1000000, currency: "INR", period: "year", visible: true },
  status: "PUBLISHED", availability: "published", acceptingApplications: true,
  applicationMethod: "native", externalUrl: null, positions: 1,
  publishedAt: "2026-12-24T00:00:00.000Z", deadlineAt: "2027-02-01T00:00:00.000Z",
  isDemo: true, demoLabel: "Demo vacancy (fictional) — not a real opening",
  organization: {
    id: "org-1", slug: "demo-labs", name: "Northwind Labs (Demo)",
    description: "Fictional demo company.", industry: "Software", sizeLabel: "11-50",
    headquarters: "Pune", websiteUrl: null, verification: "unverified",
    verified: false, isDemo: true, demoLabel: "Demo company (fictional)",
  },
  skills: { required: ["JavaScript", "React"], preferred: ["PostgreSQL"] },
  href: "/jobs/job-1", saved: false,
  screeningQuestions: [
    { id: "q1", prompt: "Available in 30 days?", type: "yes_no", required: true, options: null, minValue: null, maxValue: null, maxLength: null, position: 0 },
  ],
  myApplication: null,
};
const match = {
  coveragePercent: 56,
  methodology: "Required skills 70% + preferred 30%. Never used to auto-reject or auto-shortlist.",
  disclaimer: "“Not represented” means no Aptiverse signal was found; it does not mean you lack the skill.",
  required: { total: 2, represented: 2, skills: [
    { name: "JavaScript", kind: "required", representation: "verified", verificationLevel: 3, verificationLabel: "Verified evidence", evidenceIds: ["ev1"], learningSignals: [], points: 1 },
    { name: "React", kind: "required", representation: "self-reported", verificationLevel: 1, verificationLabel: "Self-reported", evidenceIds: [], learningSignals: [], points: 0.6 },
  ] },
  preferred: { total: 1, represented: 0, skills: [
    { name: "PostgreSQL", kind: "preferred", representation: "not-represented", verificationLevel: null, verificationLabel: null, evidenceIds: [], learningSignals: [], points: 0 },
  ] },
  gaps: [{ name: "PostgreSQL", kind: "preferred", suggestion: "Add PostgreSQL to your portfolio skills." }],
};
const application = {
  id: "app-1", source: "native", status: "SUBMITTED", job,
  external: null, submittedAt: "2026-12-24T00:00:00.000Z", withdrawnAt: null,
  createdAt: "2026-12-24T00:00:00.000Z", updatedAt: "2026-12-24T00:00:00.000Z",
  version: 2, interviews: [],
  candidate: { fullName: "Priya", email: "priya@example.com", phone: "", location: "Pune", coverLetter: "", links: null, includePortfolio: false, consentShare: true },
  documents: [], evidenceSelections: [], answers: [],
};

async function mockApi(page: Page, opts: { signedIn?: boolean } = {}) {
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/api/v1/jobs") return json({ items: [job], meta: { total: 1, page: 1, limit: 20, pageCount: 1, hasMore: false } });
    if (path === "/api/v1/jobs/filters") return json({ categories: [{ value: "Engineering", count: 1 }], employmentTypes: [], workplaceTypes: [], locations: [], skills: [] });
    if (path === "/api/v1/jobs/job-1") return json({ item: job });
    if (path === "/api/v1/jobs/job-1/match")
      return opts.signedIn ? json({ item: match }) : json({ success: false, error: "UNAUTHORIZED", message: "Sign in" }, 401);
    if (path === "/api/v1/jobs/job-1/related") return json({ items: [] });
    if (path === "/api/v1/me/applications") {
      if (!opts.signedIn) return json({ success: false, error: "UNAUTHORIZED", message: "Sign in" }, 401);
      return json({ items: [application], meta: { total: 1, page: 1, limit: 20, pageCount: 1, hasMore: false } });
    }
    if (path === "/api/v1/me/application-analytics")
      return json({ item: { active: 1, drafts: 0, upcomingInterviews: 0, offers: 0, closed: 0, responseRate: null, responseRateNote: "Response rate appears after at least 3 submitted applications.", weekly: [{ weekStart: "2026-12-21", submitted: 1 }] } });
    if (path === "/api/v1/me/interviews") return json({ items: [] });
    if (path.startsWith("/api/v1/me/applications/app-1/timeline"))
      return json({ items: [{ id: "t1", fromStatus: "DRAFT", toStatus: "SUBMITTED", actorKind: "candidate", candidateNote: null, createdAt: "2026-12-24T00:00:00.000Z" }] });
    if (path === "/api/v1/me/applications/app-1") return json({ item: application });
    return json({ items: [] });
  });
}

test("P20 job board lists real catalogue with demo label, no sample counts", async ({ page }) => {
  await mockApi(page);
  await page.goto("/jobs");
  await expect(page.getByRole("heading", { name: "Job Board" })).toBeVisible();
  await expect(page.getByText("Frontend Developer (Demo Vacancy)").first()).toBeVisible();
  await expect(page.getByText(/Demo vacancy \(fictional\)/).first()).toBeVisible();
  await expect(page.getByText("1 eligible openings")).toBeVisible();
  await expect(page.getByText(/248|sample opportunities/i)).toHaveCount(0);
});

test("P20 recommended tab requires sign-in honestly", async ({ page }) => {
  await mockApi(page);
  await page.route("**/api/v1/jobs/recommended**", (route) =>
    route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ success: false, error: "UNAUTHORIZED", message: "Sign in" }) }));
  await page.goto("/jobs");
  await page.getByRole("tab", { name: "Recommended" }).click();
  await expect(page.getByText("Sign in for recommendations")).toBeVisible();
});

test("P21 job details shows match breakdown and gaps when signed in", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/jobs/job-1");
  await expect(page.getByRole("heading", { name: /Frontend Developer/ })).toBeVisible();
  await expect(page.getByText("56%")).toBeVisible();
  await expect(page.getByText(/Verified evidence/).first()).toBeVisible();
  await expect(page.getByText(/not represented on Aptiverse/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Start application" })).toBeVisible();
});

test("P21 guest sees sign-in prompt for alignment, no fabricated match", async ({ page }) => {
  await mockApi(page);
  await page.goto("/jobs/job-1");
  await expect(page.getByText(/Sign in to see your represented-skill coverage/)).toBeVisible();
});

test("P22 guest sees sign-in state, no sample applications", async ({ page }) => {
  await mockApi(page);
  await page.goto("/applications");
  await expect(page.getByText("Sign in to see your applications")).toBeVisible();
  await expect(page.getByText(/Northwind Labs/)).toHaveCount(0);
});

test("P22 signed-in list, stats and timeline from API", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/applications");
  await expect(page.getByRole("heading", { name: "My Applications" })).toBeVisible();
  await expect(page.getByText("Submitted").first()).toBeVisible();
  await page.getByRole("button", { name: "Details & timeline" }).click();
  await expect(page.getByRole("heading", { name: "Timeline" })).toBeVisible();
});

test("P20 mobile + dark has no horizontal overflow", async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/jobs");
  await expect(page.getByRole("heading", { name: "Job Board" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
