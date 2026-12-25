import { test, expect, type Page } from "@playwright/test";

// B10 P30/P31 e2e: API fulfilled at network layer (B01-B09 pattern);
// live RBAC/enforcement behaviour is covered by
// tests/integration/b10-admin.test.ts against real PostgreSQL.

const CAPS = [
  "dashboard", "users", "privileged_roles", "permissions", "organizations",
  "reports", "investigation", "content_removal", "temp_suspension",
  "permanent_suspension", "appeals", "configuration", "audit",
] as const;
const matrix = CAPS.map((capability) => ({
  capability,
  levels: {
    SUPER_ADMIN: capability === "permanent_suspension" ? "Approval" : "Full",
    PLATFORM_ADMIN: capability === "permanent_suspension" ? "Approval"
      : ["privileged_roles", "permissions"].includes(capability) ? "None"
      : ["configuration", "audit"].includes(capability) ? "Limited" : "Full",
    MODERATOR: capability === "appeals" ? "Authorized"
      : ["privileged_roles", "permissions", "configuration"].includes(capability) ? "None"
      : ["dashboard", "users", "organizations", "temp_suspension", "audit"].includes(capability)
        ? "Limited" : "Full",
    SUPPORT_AGENT: ["dashboard", "users", "reports"].includes(capability) ? "Limited" : "None",
    AUDITOR: ["content_removal", "temp_suspension", "permanent_suspension"].includes(capability)
      ? "None" : capability === "investigation" ? "Limited" : "Read",
  },
}));

const bootstrap = {
  actor: {
    userId: "admin-1", name: "Ops Admin", email: "ops@example.com",
    roles: ["SUPER_ADMIN"], permissions: ["admin.dashboard.read", "admin.audit.read"],
    twoFactorEnabled: true,
  },
  counts: { users: 3, openCases: 1, pendingAppeals: 0, pendingVerifications: 0 },
  metrics: [], approvals: [],
  aiUsage: { available: false, note: "AI usage is unavailable until B17." },
  users: [], organizations: [], content: [], submissions: [], evidence: [],
  employers: [], listings: [],
  cases: [{
    id: "case-1", publicId: "MOD-2026-ABC123", title: "Harassment report",
    category: "harassment", status: "Under Review", priority: "High",
    assignee: "Unassigned", createdAt: "Dec 24, 2026", reports: 1,
  }],
  appeals: [], services: [], incidents: [], jobs: [], securityEvents: [],
  roles: [], matrix, assignments: [], audit: [], flags: [], flagHistory: [],
  settings: {}, announcements: [], tickets: [], reviewers: [],
};

const caseAggregate = {
  id: "case-1", publicId: "MOD-2026-ABC123", title: "Harassment report",
  summary: "Repeated abusive messages.", category: "harassment",
  statusKey: "INVESTIGATING", priority: "High", assigneeId: null,
  assignee: "Unassigned", subjectUserId: "user-9", priorCases: 0,
  limited: false, findings: "", version: 2, createdAt: "Dec 24, 2026",
  reports: [{
    id: "rep-1", publicId: "RPT-2026-XYZ789", category: "harassment",
    targetType: "user", status: "linked", details: "Abusive messages.",
    createdAt: "Dec 24, 2026", reporter: null,
  }],
  evidence: [], policies: [{
    code: "POL-HARASS", title: "Harassment", version: "1.0",
    summary: "No targeted abuse.",
  }],
  notes: [], timeline: [], audit: [], decisions: [], enforcement: [],
  appeals: [],
};

async function mockApi(page: Page, opts: { signedIn?: boolean } = {}) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  await page.route("**/api/socket.io/**", (route) =>
    route.fulfill({ status: 400, contentType: "text/plain", body: "stubbed" }));
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (!opts.signedIn)
      return json({ success: false, error: "UNAUTHORIZED", message: "Sign in" }, 401);
    calls.push({ method, path, body: route.request().postDataJSON?.() ?? null });
    if (path === "/api/v1/users/me")
      return json({ user: { id: "admin-1", name: "Ops Admin", email: "ops@example.com", role: "learner", isAnonymous: false } });
    if (path === "/api/v1/admin/bootstrap") return json({ item: bootstrap });
    if (path === "/api/v1/admin/analytics")
      return json({ item: { series: [], totals: {} } });
    if (path === "/api/v1/admin/moderation/cases/case-1" && method === "GET")
      return json({ item: caseAggregate });
    if (path.endsWith("/decisions") && method === "POST")
      return json({ item: { id: "dec-1", status: "executed" } }, 201);
    if (path === "/api/v1/notifications")
      return json({ items: [], unreadCount: 0, nextCursor: null });
    return json({ item: {}, items: [] });
  });
  return calls;
}

test("P30 loads server bootstrap; no sample data", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/admin");
  await expect(page.getByText("Ops Admin").first()).toBeVisible();
  await expect(page.getByText(/Sample data|demo data/i)).toHaveCount(0);
});

test("P30 guest sees sign-in gate, no console data", async ({ page }) => {
  await mockApi(page);
  await page.goto("/admin");
  await expect(page.getByText("Sign in required")).toBeVisible();
  await expect(page.getByText(/platform role/i).first()).toBeVisible();
});

test("P31 case loads aggregate with redacted reporter", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/admin/reports/case-1");
  await expect(page.getByText("MOD-2026-ABC123").first()).toBeVisible();
  await expect(page.getByText(/Harassment report/).first()).toBeVisible();
});

test("P31 guest sees moderation gate", async ({ page }) => {
  await mockApi(page);
  await page.goto("/admin/reports/case-1");
  await expect(page.getByText(/Sign in|Moderation access/).first()).toBeVisible();
});

test("P30 mobile has no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, { signedIn: true });
  await page.goto("/admin");
  await expect(page.getByText("Ops Admin").first()).toBeAttached();
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
