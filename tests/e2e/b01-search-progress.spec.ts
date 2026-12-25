import { test, expect, type Page } from "@playwright/test";

// B01 P13/P14 e2e: API responses are fulfilled at the network layer so the
// real TanStack Query wiring, states, keyboard and responsive/dark layouts
// are exercised deterministically (live API behaviour is covered by the
// integration suite).

async function mockSearchApi(page: Page) {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ status: 401, json: { error: "UNAUTHORIZED" } }),
  );
  await page.route("**/api/v1/search/categories", (route) =>
    route.fulfill({
      json: {
        types: [
          { type: "learning_path", count: 1 },
          { type: "topic", count: 1 },
          { type: "resource", count: 1 },
          { type: "task", count: 0 },
          { type: "note", count: 0 },
          { type: "project", count: 1 },
        ],
        techs: ["JavaScript", "React"],
        levels: ["Beginner", "Intermediate", "Advanced"],
        sources: ["Aptiverse", "MDN"],
      },
    }),
  );
  await page.route("**/api/v1/search/suggestions**", (route) =>
    route.fulfill({
      json: {
        suggestions: [
          {
            type: "topic",
            title: "Closures & Lexical Environment",
            href: "/learn/javascript/closures",
          },
        ],
        history: [],
        trending: [{ query: "closures", count: 5 }],
      },
    }),
  );
  await page.route("**/api/v1/search?**", (route) =>
    route.fulfill({
      json: {
        query: "closures",
        results: [
          {
            type: "topic",
            id: "t1",
            title: "Closures & Lexical Environment",
            description: "03 — JavaScript Internals",
            snippet: "03 — JavaScript Internals",
            href: "/learn/javascript/closures",
            meta: ["Lesson", "03 — JavaScript Internals"],
            tech: [],
            level: null,
            source: "Aptiverse",
            updatedAt: new Date().toISOString(),
            score: 108,
            saved: false,
            enrolled: false,
          },
        ],
        facets: {
          types: {
            learning_path: 1,
            topic: 1,
            resource: 0,
            task: 0,
            note: 0,
          },
        },
        meta: { total: 1, page: 1, limit: 10, pageCount: 1, hasMore: false },
      },
    }),
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
});

test("P13 search renders real-shaped results, facets and project tab", async ({
  page,
}) => {
  await mockSearchApi(page);
  await page.goto("/search?q=closures");
  await expect(page.getByText("Search Aptiverse")).toBeVisible();
  await expect(
    page.locator("article").getByRole("button", {
      name: /Closures & Lexical Environment/,
    }),
  ).toBeVisible();
  await expect(page.getByText("1 results", { exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: /Projects/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /Jobs/ })).toBeVisible();
  await expect(page.getByText(/sample/i)).toHaveCount(0);
  // Result action is a valid destination.
  await expect(
    page.getByRole("link", { name: "Open Lesson" }),
  ).toHaveAttribute("href", "/learn/javascript/closures");
  // Personal filters are disabled for guests with an explanation.
  await expect(page.getByText(/Sign in to use personal filters/)).toBeVisible();
});

test("P13 keyboard: Ctrl+K focuses, arrows + Enter pick suggestion", async ({
  page,
}) => {
  await mockSearchApi(page);
  await page.goto("/search");
  const input = page.getByLabel("Search Aptiverse");
  await expect(input).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
  await input.fill("clos");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("Closures & Lexical Environment");
});

test("P14 guest sees sign-in state, never sample analytics", async ({
  page,
}) => {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ status: 401, json: { error: "UNAUTHORIZED" } }),
  );
  await page.goto("/progress");
  await expect(page.getByText("Learning Progress")).toBeVisible();
  await expect(page.getByText("Sign in to see your progress")).toBeVisible();
  await expect(page.getByText(/42h 30m/)).toHaveCount(0);
  await expect(page.getByText(/Sample analytics/)).toHaveCount(0);
});

test("P13/P14 responsive mobile + dark theme", async ({ page }) => {
  await mockSearchApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/search?q=closures");
  await expect(page.getByText("Search Aptiverse")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(overflow).toBe(true);
  await page.getByLabel("Toggle theme").click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.theme),
    )
    .toBe("dark");
  await page.goto("/progress");
  await expect(page.getByText("Sign in to see your progress")).toBeVisible();
  const overflow2 = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(overflow2).toBe(true);
});
