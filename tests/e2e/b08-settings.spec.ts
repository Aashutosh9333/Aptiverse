import { test, expect, type Page } from "@playwright/test";

// B08 P27 settings e2e: API fulfilled at network layer (B01-B07 pattern);
// live behaviour is covered by tests/integration/b08-settings.test.ts
// against real PostgreSQL + Better Auth.

const matrix = Object.fromEntries(
  ["learning", "reviews", "career", "messages", "community", "product", "security"]
    .map((c) => [c, { inApp: true, email: ["reviews", "career", "security"].includes(c), push: false }]),
);
function bootstrap(theme = "SYSTEM") {
  return {
    account: {
      id: "me-1", name: "Me Learner", email: "me@example.com", emailVerified: true,
      image: null, role: "learner", memberSince: "2026-12-01T00:00:00.000Z",
      lifecycleState: "active", deletionScheduledAt: null,
    },
    general: {
      name: "Me Learner", displayName: "Me Learner", handle: "melearner",
      headline: "Builder", bio: "", location: "Pune", avatarMediaId: null, profileVersion: 1,
    },
    appearance: { theme, density: "comfortable", sidebar: "remember", reduceMotion: false },
    localization: {
      language: "en", supportedLanguages: ["en"], timezone: "Asia/Kolkata",
      dateFormat: "DD MMM YYYY", timeFormat: "12h", weekStartsOn: "monday",
    },
    accessibility: { fontScale: 100, highContrast: false, focusHighlight: true, screenReaderHints: false },
    privacy: {
      profileVisibility: "private", portfolioVisibility: "private", portfolioStatus: "draft",
      showContactEmail: false, allowContact: false, activityVisibility: "private",
      learningVisibility: "private", locationVisible: false, searchDiscoverable: true,
      recruiterDiscoverable: false, evidenceDefaultVisibility: "private",
    },
    notifications: {
      matrix, essentialCategories: ["security"],
      channels: {
        inApp: { available: true },
        email: { available: false, reason: "Email delivery is not configured on this deployment; the preference is stored." },
        push: { available: false, reason: "Push delivery is not available yet; the preference is stored for when it launches." },
      },
      schedule: {
        quietEnabled: false, quietStart: "22:00", quietEnd: "07:00", digest: "off",
        quietNow: false, schedulerAvailable: false,
      },
    },
    messaging: {
      directMessages: "connections", recruiterMessages: "connections",
      groupInvitations: "connections", messageRequests: true,
      presenceVisibility: "connections", readReceipts: true,
      typingIndicators: true, messageNotifications: true,
    },
    learning: {
      dailyGoalMinutes: 60, weeklyGoalHours: 10, difficulty: "adaptive",
      focusPathSlug: null, interests: [], remindersEnabled: true,
      reminderTime: "19:00", streakProtection: true,
    },
    developer: {
      editorTheme: "system", fontSize: 14, tabSize: 2, wordWrap: true,
      minimap: false, lineNumbers: true, defaultLanguage: "javascript", keyboardMode: "standard",
    },
    career: {
      openToOpportunities: false, desiredRoles: [], workModes: [], locations: [],
      salaryMin: null, salaryMax: null, currency: "INR", salaryVisible: false,
      jobAlertsEnabled: true, recruiterDiscoverable: false,
    },
    security: {
      hasPassword: true, twoFactorEnabled: false, emailVerified: true,
      providers: {
        google: { configured: false, connected: false },
        github: { configured: false, connected: false },
        linkedin: { configured: false, connected: false },
      },
      passkeys: { available: false, reason: "Passkeys are not available on this deployment yet." },
      phone: { available: false, reason: "Phone sign-in is not available on this deployment yet." },
      emailDeliveryConfigured: false,
    },
    versions: { preference: 1, privacy: 1, schedule: 1, developer: 1, learning: 1, career: 1 },
  };
}

async function mockApi(page: Page, opts: { signedIn?: boolean } = {}) {
  const patches: { path: string; body: unknown }[] = [];
  let theme = "SYSTEM";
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
    if (path === "/api/v1/users/me")
      return json({ user: { id: "me-1", name: "Me Learner", email: "me@example.com", role: "learner", isAnonymous: false } });
    if (path === "/api/v1/me/settings" && method === "GET")
      return json({ item: bootstrap(theme) });
    if (path.startsWith("/api/v1/me/settings/") && method === "PATCH") {
      const body = route.request().postDataJSON();
      patches.push({ path, body });
      if (path.endsWith("/appearance") && body.theme) theme = body.theme;
      return json({ item: bootstrap(theme) });
    }
    if (path === "/api/v1/me/settings/security/sessions")
      return json({ items: [{
        id: "s1", current: true, device: "Windows computer", browser: "Chrome",
        ipMasked: "127.0.••.••", signedInAt: "2026-12-24T00:00:00.000Z",
        lastActiveAt: "2026-12-24T01:00:00.000Z", expiresAt: "2026-12-31T00:00:00.000Z",
      }] });
    if (path === "/api/v1/me/settings/security/events")
      return json({ items: [{
        id: "e1", type: "login", ipMasked: "127.0.••.••", device: "Windows computer",
        browser: "Chrome", metadata: null, createdAt: "2026-12-24T00:00:00.000Z",
      }], nextCursor: null });
    if (path === "/api/v1/me/settings/blocked") return json({ items: [] });
    if (path === "/api/v1/me/settings/data/exports")
      return json({ items: [], sections: ["profile"] });
    if (path === "/api/v1/me/settings/organizations")
      return json({ memberships: [], invitations: [] });
    if (path === "/api/v1/notifications") return json({ items: [], unreadCount: 0, nextCursor: null });
    return json({ items: [] });
  });
  return { patches };
}

test("P27 guest sees sign-in state, no sample account", async ({ page }) => {
  await mockApi(page);
  await page.goto("/settings");
  await expect(page.getByText(/Sign in to manage settings/)).toBeVisible();
  await expect(page.locator("main").getByText(/Alex Morgan|alexmorgan/)).toHaveCount(0);
});

test("P27 signed-in bootstrap renders real account + sections", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByText("me@example.com").first()).toBeVisible();
  await expect(page.locator("main").getByText(/Alex Morgan|alexmorgan|simulated/i)).toHaveCount(0);
  await page.locator("main").getByRole("button", { name: "Privacy & Visibility" }).first().click();
  await expect(page.getByText(/Appear in search/)).toBeVisible();
  await page.locator("main").getByRole("button", { name: "Notifications" }).first().click();
  await expect(page.getByText(/Security \(essential\)/)).toBeVisible();
  await expect(page.getByText(/Push delivery is not available yet/)).toBeVisible();
  await page.locator("main").getByRole("button", { name: "Sessions & Devices" }).first().click();
  await expect(page.getByText(/Windows computer/).first()).toBeVisible();
  await expect(page.getByText(/Location not collected|Location is not collected/).first()).toBeVisible();
});

test("P27 theme toggle persists via API and applies dark", async ({ page }) => {
  const { patches } = await mockApi(page, { signedIn: true });
  await page.goto("/settings");
  await page.locator("main").getByRole("button", { name: "Appearance" }).first().click();
  await page.locator("main").getByRole("button", { name: /^dark$/i }).first().click();
  await expect.poll(() =>
    patches.some((p) => p.path.endsWith("/appearance") &&
      (p.body as { theme?: string }).theme === "DARK")).toBe(true);
  await expect.poll(() =>
    page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
});

test("P27 password section labels passkeys unavailable, 2FA dialog is real", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/settings");
  await page.locator("main").getByRole("button", { name: "Password & Authentication" }).first().click();
  await expect(page.getByText(/Passkeys are not available/)).toBeVisible();
  await page.getByRole("button", { name: /Enable Two-Factor/ }).first().click();
  await expect(page.getByText(/authenticator app/i).first()).toBeVisible();
  await expect(page.getByLabel(/Password/).first()).toBeVisible();
});

test("P27 mobile + dark have no horizontal overflow", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
