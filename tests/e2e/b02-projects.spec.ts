import { test, expect, type Page } from "@playwright/test";

// B02 P15/P16 e2e: API fulfilled at network layer (B01 pattern) so real
// TanStack wiring/states/responsive/dark are exercised deterministically;
// live API behaviour is covered by tests/integration/b02-projects.test.ts.

const summary = {
  id: "task-platform",
  slug: "task-platform",
  title: "Full-Stack Task Management Platform",
  summary: "Build a production-style task platform end to end.",
  description: "Build a production-style task platform end to end.",
  category: "Full-Stack",
  level: "intermediate",
  mode: "guided",
  status: "published",
  visibility: "public",
  featured: true,
  estimatedHoursMin: 20,
  estimatedHoursMax: 25,
  milestoneCount: 10,
  taskCount: 59,
  technologies: ["React", "Node.js", "PostgreSQL"],
  skills: ["REST APIs"],
  prerequisiteSkills: ["JavaScript"],
  saved: false,
  enrolled: false,
  enrollmentStatus: null,
  progress: null,
  isPersonal: false,
  recommendation: { score: 25, reasons: ["Featured project"] },
};

const counts = {
  all: 9, recommended: 9, guided: 6, independent: 3,
  mine: 0, saved: 0, completed: 0, active: 0, verified: 0,
};

function workspaceBody(enrolled: boolean, doneCount: number) {
  const tasks = [1, 2, 3].map((n) => ({
    id: `task-platform-m01-t0${n}`,
    position: n,
    title: `Workspace task ${n}`,
    description: "",
    required: true,
    progressStatus: n <= doneCount ? "completed" : "pending",
  }));
  return {
    item: {
      project: {
        ...summary,
        enrolled,
        functionalRequirements: ["Users can manage tasks"],
        nonFunctionalRequirements: ["Responsive UI"],
        architecture: {
          layers: [{ label: "Frontend", value: "React" }],
          facts: [{ label: "Database", value: "PostgreSQL" }],
        },
      },
      viewer: { signedIn: enrolled, enrolled, isOwner: false },
      enrollment: enrolled
        ? {
            id: "enr-1", status: "active",
            startedAt: new Date().toISOString(),
            repositoryUrl: null, verified: false,
          }
        : null,
      milestones: [
        {
          id: "task-platform-m01", position: 1,
          title: "Planning and Setup",
          description: "Plan the platform.",
          required: true, estimatedHours: 2,
          status: doneCount === 3 ? "completed" : "in_progress",
          progress: { completedRequired: doneCount, totalRequired: 3 },
          tasks,
        },
      ],
      progress: {
        completedRequiredTasks: doneCount, totalRequiredTasks: 3,
        completedTasks: doneCount, totalTasks: 3,
        pct: Math.round((doneCount / 3) * 100),
        completedMilestones: doneCount === 3 ? 1 : 0, totalMilestones: 1,
        currentMilestone: { id: "task-platform-m01", position: 1, title: "Planning and Setup" },
        submissionStatus: null, verified: false, evidenceId: null,
        note: "100% progress is not verified evidence.",
      },
      readiness: {
        checks: [
          { key: "requirements", label: "Project requirements documented", done: true, detail: "" },
          { key: "repository", label: "Repository connected", done: false, detail: "" },
          { key: "milestones", label: "All mandatory milestones completed", done: doneCount === 3, detail: "" },
        ],
        passed: doneCount === 3 ? 2 : 1, total: 3,
        ready: false, missing: ["repository"],
      },
      submission: null,
      repository: {
        connected: false, repositoryUrl: null, fullName: null,
        branch: "main", deploymentUrl: null, readmeUrl: null,
        statsAvailable: false,
        statsNote: "Repository statistics are unavailable (no GitHub integration).",
      },
      items: { note: [], test_case: [], deliverable: [], architecture_decision: [], custom_task: [] },
      activity: [],
      resources: [
        { id: "r1", title: "React Docs", sourceLabel: "react.dev", url: "https://react.dev" },
      ],
      coach: {
        label: "Rule-based coach (simulation — not AI)",
        suggestions: ["Focus on milestone 1: Planning and Setup."],
      },
      recordedTime: { available: false, note: "Recorded time is not tracked yet." },
    },
  };
}

async function mockCatalogue(page: Page) {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ status: 401, json: { error: "UNAUTHORIZED" } }),
  );
  await page.route("**/api/v1/projects/categories", (route) =>
    route.fulfill({
      json: {
        categories: [{ name: "Full-Stack", count: 3 }],
        technologies: [{ name: "React", count: 5 }],
        skills: ["REST APIs"],
        levels: ["beginner", "intermediate", "advanced"],
        modes: ["guided", "independent"],
      },
    }),
  );
  await page.route("**/api/v1/projects?**", (route) =>
    route.fulfill({
      json: {
        items: [summary],
        counts,
        meta: { total: 9, page: 1, limit: 12, pageCount: 1, hasMore: false },
      },
    }),
  );
}

test("A: P15 guest catalogue shows real-shaped projects, counts, guest label", async ({ page }) => {
  await mockCatalogue(page);
  await page.goto("/projects");
  await expect(page.getByText("Full-Stack Task Management Platform").first()).toBeVisible();
  await expect(page.getByText(/guest/i).first()).toBeVisible();
  await expect(page.getByText("Featured project").first()).toBeVisible();
  // No invented sample metrics from the prototype era.
  await expect(page.getByText("64 projects")).toHaveCount(0);
});

test("B: P16 guest preview is zero-progress and labelled, no sample workspace", async ({ page }) => {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ status: 401, json: { error: "UNAUTHORIZED" } }),
  );
  await page.route("**/api/v1/projects/task-platform/workspace", (route) =>
    route.fulfill({ json: workspaceBody(false, 0) }),
  );
  await page.goto("/projects/task-platform");
  await expect(page.getByText(/Guest preview/i).first()).toBeVisible();
  await expect(page.getByText("0%").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Sign In to Start/i })).toBeVisible();
  await expect(page.getByText(/14h 25m|6\/10 milestones completed/i)).toHaveCount(0);
  await expect(page.getByText(/not tracked yet/i).first()).toBeVisible();
});

test("C: P16 enrolled task toggle persists through invalidation", async ({ page }) => {
  let done = 0;
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ json: { user: { id: "u1", name: "Learner", role: "learner" } } }),
  );
  await page.route("**/api/v1/projects/task-platform/workspace", (route) =>
    route.fulfill({ json: workspaceBody(true, done) }),
  );
  await page.route("**/api/v1/users/me/projects/task-platform/tasks/**", (route) => {
    done = 1;
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("/projects/task-platform");
  await expect(page.getByText("Workspace task 1")).toBeVisible();
  // Controlled checkbox: state flips after mutation + invalidation refetch.
  await page.getByLabel("Workspace task 1").click();
  await expect(page.getByLabel("Workspace task 1")).toBeChecked();
  await expect(page.getByText(/1 of 3 required tasks/i).first()).toBeVisible();
});

test("D: submit dialog collects repository/deployment/README/summary", async ({ page }) => {
  await page.route("**/api/v1/users/me", (route) =>
    route.fulfill({ json: { user: { id: "u1", name: "Learner", role: "learner" } } }),
  );
  await page.route("**/api/v1/projects/task-platform/workspace", (route) =>
    route.fulfill({ json: workspaceBody(true, 3) }),
  );
  await page.goto("/projects/task-platform");
  await page.getByRole("button", { name: /Submit for Review/i }).first().click();
  await expect(page.getByLabel(/GitHub repository URL/i)).toBeVisible();
  await expect(page.getByLabel(/Deployment URL/i)).toBeVisible();
  await expect(page.getByLabel(/README URL/i)).toBeVisible();
  await expect(page.getByLabel(/summary/i)).toBeVisible();
});

test("E: P15/P16 responsive + dark without horizontal overflow", async ({ page }) => {
  await mockCatalogue(page);
  await page.route("**/api/v1/projects/task-platform/workspace", (route) =>
    route.fulfill({ json: workspaceBody(false, 0) }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const path of ["/projects", "/projects/task-platform"]) {
    await page.goto(path);
    await page.waitForTimeout(600);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }
});
