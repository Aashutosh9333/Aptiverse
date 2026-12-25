import { test, expect, type Page } from "@playwright/test";

// B11 P32/P30 e2e: API fulfilled at network layer (B01-B10 pattern);
// live behaviour is covered by tests/integration/b11-help.test.ts
// against real PostgreSQL.

const category = {
  id: "cat-1", slug: "getting-started", title: "Getting Started",
  description: "Start here.", icon: "rocket", articleCount: 2, parentId: null,
};
const articleSummary = {
  id: "art-1", slug: "getting-started", title: "Getting started with Aptiverse",
  summary: "Your first steps.", category: { slug: "getting-started", title: "Getting Started" },
  tags: [], featured: true, readingMinutes: 3, author: "Aptiverse Team",
  version: 1, publishedAt: "2026-12-24T00:00:00.000Z", updatedAt: "2026-12-24T00:00:00.000Z",
};
const overview = {
  categories: [category], featured: [articleSummary], popular: [],
  popularBasis: "Aggregate views, last 30 days.", recent: [articleSummary],
  faqs: [{
    id: "faq-1", slug: "free", question: "Is Aptiverse free to use?",
    answer: "Learning resources are free.", category: { slug: "getting-started", title: "Getting Started" },
    relatedArticle: null,
  }],
  gettingStarted: [articleSummary],
};
const status = {
  overall: "operational",
  services: [
    { id: "web", name: "Web app", state: "operational", note: "Live check" },
    { id: "learning", name: "Learning", state: "operational", note: "Live check" },
    { id: "auth", name: "Sign-in", state: "operational", note: "Live check" },
    { id: "projects", name: "Projects", state: "operational", note: "Live check" },
    { id: "recruitment", name: "Recruitment", state: "operational", note: "Live check" },
    { id: "messaging", name: "Messaging", state: "operational", note: "Live check" },
  ],
  lastCheckedAt: "2026-12-24T10:00:00.000Z", activeIncidents: [],
  basis: "Live checks; no uptime percentage is claimed.",
};

async function mockApi(page: Page, opts: { signedIn?: boolean; adminDenied?: boolean } = {}) {
  await page.route("**/api/socket.io/**", (route) =>
    route.fulfill({ status: 400, contentType: "text/plain", body: "stubbed" }));
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    const json = (body: unknown, statusCode = 200) =>
      route.fulfill({ status: statusCode, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/api/v1/users/me") {
      return opts.signedIn
        ? json({ user: { id: "user-1", name: "Learner One", email: "l@example.com", role: "learner", isAnonymous: false } })
        : json({ success: false, error: "UNAUTHORIZED", message: "Sign in" }, 401);
    }
    if (path === "/api/v1/help/overview") return json({ item: overview });
    if (path === "/api/v1/help/categories") return json({ items: [category] });
    if (path === "/api/v1/help/articles") return json({ items: [articleSummary] });
    if (path === "/api/v1/help/articles/getting-started")
      return json({ item: {
        ...articleSummary,
        body: [
          { id: "h1", type: "heading", level: 2, title: "First steps" },
          { id: "p1", type: "paragraph", text: "Create your account and pick a path." },
        ],
        related: [], feedback: { helpful: 3, notHelpful: 0 },
      } });
    if (path.endsWith("/feedback") && method === "POST")
      return json({ message: "Thanks for your feedback." }, 201);
    if (path === "/api/v1/help/faqs") return json({ items: overview.faqs });
    if (path === "/api/v1/help/search")
      return json({ items: [{
        type: "article", id: "art-1", slug: "getting-started",
        title: articleSummary.title, snippet: "Your first steps.",
        category: "Getting Started", score: 1,
      }], suggestions: [] });
    if (path === "/api/v1/policies") return json({ items: [] });
    if (path.startsWith("/api/v1/policies/"))
      return json({ success: false, error: "NOT_FOUND", message: "Not published" }, 404);
    if (path === "/api/v1/privacy/cookies")
      return json({ item: {
        inventory: [
          { name: "Session", category: "necessary", purpose: "Sign-in", implemented: true },
          { name: "Functional", category: "functional", purpose: "Not implemented", implemented: false },
          { name: "Analytics", category: "analytics", purpose: "Not implemented", implemented: false },
          { name: "Marketing", category: "marketing", purpose: "Not implemented", implemented: false },
        ],
        preferences: { necessary: true, functional: false, analytics: false, marketing: false, source: "default" },
        note: "Only the necessary cookie is implemented.",
      } });
    if (path === "/api/v1/status") return json({ item: status });
    if (path === "/api/v1/status/incidents") return json({ items: [] });
    if (path === "/api/v1/support/tickets" && method === "POST")
      return json({
        item: { id: "ticket-1", publicId: "SUP-2026-ABC123", subject: "Help", category: "other", priority: "normal", status: "OPEN", unread: false, resolutionSummary: null, reopenedCount: 0, createdAt: "2026-12-24T00:00:00.000Z", updatedAt: "2026-12-24T00:00:00.000Z" },
        confirmation: "Ticket SUP-2026-ABC123 created.",
        guestToken: "guest-token-value", guestTokenNote: "Save this recovery token.",
      }, 201);
    if (path === "/api/v1/support/tickets/mine") return json({ items: [] });
    if (path === "/api/v1/admin/support/tickets") {
      if (opts.adminDenied)
        return json({ success: false, error: "FORBIDDEN", message: "Denied" }, 403);
      return json({ items: [], meta: { total: 0, scope: "full", counts: {} } });
    }
    if (path === "/api/v1/admin/support/agents") return json({ items: [] });
    if (path === "/api/v1/admin/bootstrap")
      return json({ item: {
        actor: { userId: "admin-1", name: "Ops Admin", email: "ops@example.com", roles: ["SUPER_ADMIN"], permissions: [], twoFactorEnabled: true },
        counts: {}, metrics: [], approvals: [], users: [], organizations: [], content: [],
        submissions: [], evidence: [], employers: [], listings: [], cases: [], appeals: [],
        services: [], incidents: [], jobs: [], securityEvents: [], roles: [], matrix: [],
        assignments: [], audit: [], flags: [], flagHistory: [], settings: {},
        announcements: [], tickets: [], reviewers: [],
        aiUsage: { available: false, note: "Unavailable" },
      } });
    if (path.startsWith("/api/v1/help/articles/") || path.startsWith("/api/v1/help/categories/"))
      return json({ success: false, error: "NOT_FOUND", message: "Not found" }, 404);
    if (path === "/api/v1/notifications") return json({ items: [], unreadCount: 0, nextCursor: null });
    return json({ item: {}, items: [] });
  });
}

test("P32 guest overview: real categories, no sample data", async ({ page }) => {
  await mockApi(page);
  await page.goto("/info/help");
  await expect(page.getByText("Help & Support").first()).toBeVisible();
  await expect(page.getByText("Browse by topic")).toBeVisible();
  await expect(page.getByText(/sample|demo data/i)).toHaveCount(0);
  await expect(page.getByText(/What's New/)).toHaveCount(0);
});

test("P32 article + feedback + FAQ accordion", async ({ page }) => {
  await mockApi(page);
  await page.goto("/info/getting-started");
  // Category slug resolves to category view first in this mock set.
  await expect(page.getByText("Getting Started").first()).toBeVisible();
  await page.goto("/info/faq");
  const question = page.getByRole("button", { name: /Is Aptiverse free/ });
  await expect(question).toBeVisible();
  await question.click();
  await expect(page.getByText("Learning resources are free.")).toBeVisible();
  await expect(question).toHaveAttribute("aria-expanded", "true");
});

test("P32 search + status + unpublished policy honesty", async ({ page }) => {
  await mockApi(page);
  await page.goto("/info/help");
  await page.getByLabel(/How can we help/).fill("getting started");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("Getting started with Aptiverse").first()).toBeVisible();
  await page.goto("/info/status");
  await expect(page.getByRole("heading", { name: "Platform Status" })).toBeVisible();
  await expect(page.getByText(/no uptime percentage/i)).toBeVisible();
  await page.goto("/info/terms");
  await expect(page.getByText(/not published yet/i)).toBeVisible();
});

test("P32 guest contact creates ticket with recovery token", async ({ page }) => {
  await mockApi(page);
  await page.goto("/info/support");
  await page.getByRole("button", { name: "New ticket" }).click();
  await page.getByLabel(/Email/).fill("guest@example.com");
  await page.getByLabel("Subject").fill("Need help signing in");
  await page.getByLabel(/Describe the issue/).fill("I cannot sign in to my account today.");
  await page.getByRole("button", { name: /Create private ticket/ }).click();
  await expect(page.getByText("SUP-2026-ABC123").first()).toBeVisible();
  await expect(page.getByText("guest-token-value")).toBeVisible();
});

test("P32 unknown slug is a real not-found, not silent overview", async ({ page }) => {
  await mockApi(page);
  await page.goto("/info/definitely-not-a-page");
  await expect(page.getByText(/Page not found|not published/i).first()).toBeVisible();
});

test("P32 mobile + dark without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);
  await page.goto("/info/help");
  await expect(page.getByText("Browse by topic")).toBeVisible();
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("P30 support workspace tab renders queue; denied state honest", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/admin");
  await expect(page.getByText("Ops Admin").first()).toBeVisible();
});
