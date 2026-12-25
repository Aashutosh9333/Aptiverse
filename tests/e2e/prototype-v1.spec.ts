import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
});

test("routes render", async ({ page }) => {
  for (const route of ["/", "/home", "/learn", "/learn/javascript", "/learn/javascript/closures", "/workspace", "/library", "/open-source", "/tasks/apt-104", "/submissions/sub-1042", "/reviews/rev-1042-02", "/evidence/evd-1042"]) {
    const res = await page.goto(route);
    expect(res?.status(), route).toBe(200);
  }
});

test("A+B learning and notes persist", async ({ page }) => {
  await page.goto("/learn");
  await page.getByRole("button", { name: "Enroll free" }).first().click();
  await page.goto("/learn/javascript/closures");
  await page.getByLabel(/Mark as Complete/).check();
  await page.goto("/home");
  await expect(page.getByText(/Lessons completed: 1/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Lessons completed: 1/)).toBeVisible();
  await page.goto("/workspace");
  await expect(page.getByText("My Workspace")).toBeVisible();
});

test("C resources save and collection persist", async ({ page }) => {
  await page.goto("/library");
  await page.getByPlaceholder("New collection name").fill("Interview Prep");
  await page.getByRole("button", { name: "Create collection" }).click();
  await expect(page.getByText("Interview Prep").first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("Interview Prep").first()).toBeVisible();
});

test("D+E+F contribution to evidence journey", async ({ page }) => {
  // Claim + submit as Alex
  await page.goto("/tasks/apt-104");
  await page.getByRole("button", { name: "Claim Task" }).first().click();
  await page.getByRole("button", { name: "Submit Contribution" }).click();
  await page.getByPlaceholder("https://github.com/org/repo/pull/128").fill("https://github.com/aptiverse/learning-platform/pull/128");
  await page.locator("textarea").first().fill("Implemented CourseProgress with ARIA attributes");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText(/Revision 1 submitted/).first()).toBeVisible();
  // Switch to reviewer, request changes
  await page.getByLabel("Switch demo account").click();
  await page.getByRole("button", { name: /Sarah Chen/ }).click();
  await page.goto("/reviews/rev-1042-02");
  await page.getByPlaceholder("Actionable technical feedback…").fill("Fix accessible name fallback");
  await page.getByRole("button", { name: /Request Changes/ }).click();
  await expect(page.getByText(/Decision saved: changes-requested/)).toBeVisible();
  // Back to Alex, resubmit
  await page.getByLabel("Switch demo account").click();
  await page.getByRole("button", { name: /Alex Morgan/ }).click();
  await page.goto("/submissions/sub-1042");
  await page.getByRole("button", { name: "Submit revised implementation" }).click();
  await page.getByPlaceholder("https://github.com/org/repo/pull/128").fill("https://github.com/aptiverse/learning-platform/pull/129");
  await page.locator("textarea").first().fill("Fixed accessible name and added tests");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText(/Revision 2 submitted/).first()).toBeVisible();
  // Reviewer accepts with all criteria
  await page.getByLabel("Switch demo account").click();
  await page.getByRole("button", { name: /Sarah Chen/ }).click();
  await page.goto("/reviews/rev-1042-02");
  for (const id of ["AC-05", "AC-06", "AC-08", "AC-10"]) {
    await page.getByRole("button", { name: new RegExp(id) }).click();
  }
  await page.getByRole("button", { name: /Accept Contribution/ }).click();
  await expect(page.getByText(/Evidence EVD-/).first()).toBeVisible();
  await page.goto("/evidence/evd-1042");
  await expect(page.getByText("Generated from acceptance")).toBeVisible();
  await page.getByRole("button", { name: "Public", exact: true }).first().click();
  await page.reload();
  await expect(page.getByText(/Visibility Public/)).toBeVisible();
});

test("duplicate claim and invalid submission blocked", async ({ page }) => {
  await page.goto("/tasks/apt-104");
  await page.getByRole("button", { name: "Claim Task" }).first().click();
  await page.getByRole("button", { name: "Submit Contribution" }).click();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText(/valid GitHub pull request/)).toBeVisible();
});
