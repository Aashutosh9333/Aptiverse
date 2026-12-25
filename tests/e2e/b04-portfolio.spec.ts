import { test, expect, type Page } from "@playwright/test";

// B04 P18/P19 e2e: API fulfilled at network layer (B01–B03 pattern);
// live API behaviour is covered by tests/integration/b04-portfolio.test.ts.

const verification = (level: number, label: string, evidenceCount = 0) => ({
  level,
  label,
  evidenceCount,
  evidenceIds: evidenceCount ? ["EVD-TEST-1"] : [],
  learningSignals: level >= 2 ? ["Completed lesson"] : [],
});

const editorAggregate = {
  profile: {
    handle: "priya-dev",
    displayName: "Priya Dev",
    headline: "React developer",
    summary: "Builds web apps",
    about: "About Priya",
    location: "Pune, India",
    availability: "Open to Work",
    currentFocus: "React",
    preferredStack: "React, Node.js",
    focusTags: ["React"],
    avatarMediaId: null,
    avatarUrl: null,
    coverMediaId: null,
    coverUrl: null,
    contactEmail: null,
    showContactEmail: false,
    allowContact: true,
    visibility: "public",
    restricted: false,
    version: 3,
  },
  portfolio: {
    id: "pf-1",
    status: "draft",
    visibility: "public",
    effectiveVisibility: "public",
    template: "Professional",
    accent: "Indigo",
    resumeMediaId: null,
    resumeVisibility: "private",
    version: 5,
    publishedVersion: 0,
    publishedAt: null,
    unpublishedAt: null,
    draftDirty: false,
    publicUrl: "/p/priya-dev",
  },
  sections: [
    { id: "s1", key: "profile", title: "Profile & Introduction", visible: true, position: 0 },
    { id: "s2", key: "about", title: "About Me", visible: true, position: 1 },
    { id: "s3", key: "skills", title: "Technical Skills", visible: true, position: 2 },
    { id: "s4", key: "projects", title: "Featured Projects", visible: true, position: 3 },
    { id: "s5", key: "evidence", title: "Engineering Evidence", visible: true, position: 4 },
    { id: "s6", key: "contributions", title: "Open-Source Contributions", visible: true, position: 5 },
    { id: "s7", key: "experience", title: "Work Experience", visible: true, position: 6 },
    { id: "s8", key: "education", title: "Education", visible: true, position: 7 },
    { id: "s9", key: "certifications", title: "Certifications", visible: true, position: 8 },
    { id: "s10", key: "resume", title: "Resume & Links", visible: true, position: 9 },
    { id: "s11", key: "contact", title: "Contact", visible: true, position: 10 },
  ],
  skills: [
    {
      id: "sk1", name: "React", category: "Frontend", claimedLevel: "advanced",
      visibility: "public", position: 0,
      verification: verification(3, "Verified evidence", 1),
    },
    {
      id: "sk2", name: "SQL", category: "Database", claimedLevel: "beginner",
      visibility: "public", position: 1,
      verification: verification(1, "Self-reported"),
    },
  ],
  derivedSkills: [],
  projects: [],
  contributions: [],
  evidence: [],
  education: [],
  experience: [],
  certifications: [],
  socialLinks: [],
  aggregation: {},
  analytics: {
    last30Days: {
      views: 12, uniqueVisitorsEstimate: 9, projectClicks: 2,
      evidenceClicks: 1, contactClicks: 0, shareClicks: 0, resumeClicks: 0,
    },
  },
  completeness: 60,
};

const publicDto = {
  profile: {
    displayName: "Priya Dev",
    handle: "priya-dev",
    headline: "React developer",
    summary: "Builds web apps",
    about: "About Priya",
    location: "Pune, India",
    focusTags: ["React"],
    availability: "Open to Work",
    currentFocus: "React",
    preferredStack: "React, Node.js",
    memberSince: "2026-01-01T00:00:00.000Z",
    allowContact: true,
    contactEmail: null,
    avatarUrl: null,
    coverUrl: null,
  },
  template: "Professional",
  accent: "Indigo",
  visibility: "public",
  indexable: true,
  publishedAt: "2026-12-24T00:00:00.000Z",
  sections: editorAggregate.sections.map(({ key, title, visible, position }) => ({
    key, title, visible, position,
  })),
  skills: [
    {
      name: "React", category: "Frontend", claimedLevel: "advanced",
      verification: verification(3, "Verified evidence", 1),
    },
    {
      name: "SQL", category: "Database", claimedLevel: "beginner",
      verification: verification(1, "Self-reported"),
    },
  ],
  projects: [],
  contributions: [],
  evidence: [],
  education: [],
  experience: [],
  certifications: [],
  socialLinks: [],
  resume: null,
  metrics: {
    projects: 0, verifiedProjects: 0, evidence: 1, contributions: 0,
    verifiedContributions: 0, skills: 2, verifiedSkills: 1,
    learningBackedSkills: 0,
  },
};

async function mockEditor(page: Page) {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ json: { user: { id: "u1", name: "Priya Dev", role: "learner" } } }),
  );
  await page.route("**/api/v1/me/portfolio", (route) =>
    route.fulfill({ json: { item: editorAggregate } }),
  );
}

test("A: P18 guest sees labelled sign-in state, no sample draft", async ({ page }) => {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ status: 401, json: { error: "UNAUTHORIZED" } }),
  );
  await page.route("**/api/v1/me/portfolio", (route) =>
    route.fulfill({ status: 401, json: { error: "UNAUTHORIZED", message: "Sign in" } }),
  );
  await page.goto("/portfolio");
  await expect(page.getByText("Sign in to edit your portfolio")).toBeVisible();
  // No sample draft in the editor itself (app shell demo identity is out of scope).
  await expect(page.locator("main").getByText("Alex Morgan")).toHaveCount(0);
});

test("B: P18 signed-in editor shows real rows + 3-level labels", async ({ page }) => {
  await mockEditor(page);
  await page.goto("/portfolio");
  await expect(page.getByText("Portfolio Editor").first()).toBeVisible();
  await page.getByRole("button", { name: /Technical Skills|Skills/ }).first().click();
  await expect(page.getByText("React").first()).toBeVisible();
  await expect(page.getByText(/Verified evidence/).first()).toBeVisible();
  await expect(page.getByText(/Self-reported/).first()).toBeVisible();
});

test("C: P19 published portfolio renders with verification labels", async ({ page }) => {
  await page.route("**/api/v1/public/profiles/priya-dev", (route) =>
    route.fulfill({ json: { item: publicDto } }),
  );
  await page.route("**/api/v1/public/profiles/priya-dev/view", (route) =>
    route.fulfill({ json: { ok: true, counted: true } }),
  );
  await page.goto("/p/priya-dev");
  await expect(page.getByText("Priya Dev").first()).toBeVisible();
  await expect(page.getByText(/Verified evidence/).first()).toBeVisible();
  await expect(page.getByText(/Self-reported/).first()).toBeVisible();
  await expect(page.getByText("Alex Morgan")).toHaveCount(0);
});

for (const [handle, code, text] of [
  ["someone-private", "PROFILE_PRIVATE", /private/i],
  ["someone-draft", "PROFILE_UNPUBLISHED", /not published|unpublished/i],
  ["no-such-person", "PROFILE_NOT_FOUND", /not found/i],
] as const) {
  test(`D: P19 ${code} state`, async ({ page }) => {
    await page.route(`**/api/v1/public/profiles/${handle}`, (route) =>
      route.fulfill({ status: 404, json: { error: code, message: code } }),
    );
    await page.goto(`/p/${handle}`);
    await expect(page.getByText(text).first()).toBeVisible();
    await expect(page.getByText("Priya Dev")).toHaveCount(0);
  });
}

test("E: P19 mobile + dark, no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/api/v1/public/profiles/priya-dev", (route) =>
    route.fulfill({ json: { item: publicDto } }),
  );
  await page.route("**/api/v1/public/profiles/priya-dev/view", (route) =>
    route.fulfill({ json: { ok: true, counted: true } }),
  );
  await page.goto("/p/priya-dev");
  await expect(page.getByText("Priya Dev").first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
