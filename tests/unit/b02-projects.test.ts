import { describe, expect, it } from "vitest";
import {
  coachSuggestions,
  computeProgress,
  enrollmentTransitionAllowed,
  githubFullName,
  isGithubRepoUrl,
  milestoneStatus,
  readinessChecks,
  recommendationScore,
  type MilestoneLike,
} from "../../apps/api/src/modules/projects/service";
import { slugify } from "../../apps/api/src/modules/projects/catalogue-seed-data";
import {
  parseWith,
  projectCatalogueQuerySchema,
  projectRevisionCreateSchema,
  projectTaskProgressSchema,
  workspaceItemCreateSchema,
} from "../../packages/validation/src/index";
import { ACHIEVEMENT_DEFS } from "../../apps/api/src/modules/activity/service";

// B02 unit coverage: pure project rules + shared validation contracts.

const milestones: MilestoneLike[] = [
  {
    id: "m1", position: 1, title: "One", required: true,
    tasks: [
      { id: "t1", required: true },
      { id: "t2", required: true },
      { id: "t3", required: false },
    ],
  },
  {
    id: "m2", position: 2, title: "Two", required: true,
    tasks: [{ id: "t4", required: true }],
  },
];

describe("server progress maths", () => {
  it("counts required tasks only for pct and milestone completion", () => {
    const p = computeProgress(milestones, new Set(["t1", "t3"]));
    expect(p).toMatchObject({
      completedRequiredTasks: 1,
      totalRequiredTasks: 3,
      pct: 33,
      completedMilestones: 0,
    });
    expect(p.currentMilestone?.id).toBe("m1");
  });

  it("optional tasks never block a milestone; 100% needs all required", () => {
    const p = computeProgress(milestones, new Set(["t1", "t2", "t4"]));
    expect(p.pct).toBe(100);
    expect(p.completedMilestones).toBe(2);
    expect(p.currentMilestone).toBeNull();
  });

  it("zero required tasks is 0%, not NaN", () => {
    expect(computeProgress([], new Set()).pct).toBe(0);
  });

  it("milestone status derives completed/in_progress/pending", () => {
    expect(milestoneStatus(milestones[0], new Set(["t1", "t2"]), "m2")).toBe("completed");
    expect(milestoneStatus(milestones[1], new Set(), "m2")).toBe("in_progress");
    expect(milestoneStatus(milestones[1], new Set(), "m1")).toBe("pending");
  });
});

describe("readiness checks (8, submission gate)", () => {
  const base = {
    hasRequirements: true,
    repositoryUrl: "https://github.com/owner/repo",
    hasArchitecture: true,
    requiredTasksComplete: true,
    testCasesTotal: 2,
    testCasesPassed: 2,
    readmeUrl: "https://github.com/owner/repo#readme",
    deploymentUrl: "https://app.example.com",
    summary: "Built the whole thing end to end.",
  };
  it("all green is ready", () => {
    const r = readinessChecks(base);
    expect(r).toMatchObject({ passed: 8, total: 8, ready: true, missing: [] });
  });
  it("no test cases and a failed test both block", () => {
    expect(readinessChecks({ ...base, testCasesTotal: 0, testCasesPassed: 0 }).missing).toContain("tests");
    expect(readinessChecks({ ...base, testCasesPassed: 1 }).missing).toContain("tests");
  });
  it("bad repo URL and short summary block with named keys", () => {
    const r = readinessChecks({ ...base, repositoryUrl: "https://gitlab.com/a/b", summary: "short" });
    expect(r.missing).toEqual(expect.arrayContaining(["repository", "summary"]));
    expect(r.ready).toBe(false);
  });
});

describe("deterministic recommendations with reasons", () => {
  const profile = {
    technologies: new Set(["react", "node.js"]),
    currentLevel: "beginner",
    enrolledProjectIds: new Set<string>(),
    completedProjectIds: new Set<string>(),
  };
  it("scores overlap, featured and level fit transparently", () => {
    const r = recommendationScore(
      { id: "p1", level: "beginner", featured: true, technologies: ["React", "PostgreSQL"] },
      profile,
    );
    expect(r.score).toBe(10 + 15 + 10);
    expect(r.reasons.join(" ")).toMatch(/React/);
    expect(r.reasons).toContain("Featured project");
  });
  it("enrolled/completed projects are pushed to the bottom", () => {
    const r = recommendationScore(
      { id: "p1", level: "beginner", featured: true, technologies: ["React"] },
      { ...profile, enrolledProjectIds: new Set(["p1"]) },
    );
    expect(r.score).toBeLessThan(0);
  });
  it("guest profile still explains itself", () => {
    const r = recommendationScore(
      { id: "p2", level: "advanced", featured: false, technologies: [] },
      { technologies: new Set(), currentLevel: null, enrolledProjectIds: new Set(), completedProjectIds: new Set() },
    );
    expect(r.reasons.length).toBeGreaterThan(0);
  });
});

describe("enrollment transitions + GitHub URL validation", () => {
  it("completed is server-only", () => {
    expect(enrollmentTransitionAllowed("active", "paused")).toBe(true);
    expect(enrollmentTransitionAllowed("archived", "active")).toBe(true);
    expect(enrollmentTransitionAllowed("active", "completed")).toBe(false);
    expect(enrollmentTransitionAllowed("completed", "active")).toBe(false);
  });
  it("accepts only https github.com/owner/repo shapes", () => {
    expect(isGithubRepoUrl("https://github.com/owner/repo")).toBe(true);
    expect(isGithubRepoUrl("https://github.com/owner/repo.git")).toBe(true);
    expect(isGithubRepoUrl("http://github.com/owner/repo")).toBe(false);
    expect(isGithubRepoUrl("https://github.com/owner")).toBe(false);
    expect(isGithubRepoUrl("https://github.com/owner/repo/issues")).toBe(false);
    expect(isGithubRepoUrl("https://github.com.evil.com/owner/repo")).toBe(false);
    expect(isGithubRepoUrl("javascript:alert(1)")).toBe(false);
    expect(githubFullName("https://github.com/owner/repo.git")).toBe("owner/repo");
  });
});

describe("rule-based coach (simulation, deterministic)", () => {
  const progress = computeProgress(milestones, new Set());
  const readiness = readinessChecks({
    hasRequirements: true, repositoryUrl: null, hasArchitecture: true,
    requiredTasksComplete: false, testCasesTotal: 0, testCasesPassed: 0,
    readmeUrl: null, deploymentUrl: null, summary: null,
  });
  it("guest and verified states get honest single suggestions", () => {
    expect(coachSuggestions({ enrolled: false, progress, readiness, submissionStatus: null, verified: false, repositoryConnected: false })[0]).toMatch(/Start the project/);
    expect(coachSuggestions({ enrolled: true, progress, readiness, submissionStatus: "accepted", verified: true, repositoryConnected: true })[0]).toMatch(/Verified by review/);
  });
  it("enrolled coach points at current milestone + repository", () => {
    const s = coachSuggestions({ enrolled: true, progress, readiness, submissionStatus: null, verified: false, repositoryConnected: false });
    expect(s.join(" ")).toMatch(/milestone 1/);
    expect(s.join(" ")).toMatch(/repository/i);
  });
});

describe("shared validation contracts", () => {
  it("catalogue query defaults and rejects bad enum values", () => {
    const ok = parseWith(projectCatalogueQuerySchema, {});
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.data).toMatchObject({ tab: "all", sort: "recommended", page: 1 });
    expect(parseWith(projectCatalogueQuerySchema, { level: "expert" }).ok).toBe(false);
    expect(parseWith(projectCatalogueQuerySchema, { limit: 500 }).ok).toBe(false);
  });
  it("revision requires GitHub repo + real summary", () => {
    expect(
      parseWith(projectRevisionCreateSchema, {
        repositoryUrl: "https://gitlab.com/a/b",
        summary: "A long enough summary here",
      }).ok,
    ).toBe(false);
    const ok = parseWith(projectRevisionCreateSchema, {
      repositoryUrl: "https://github.com/owner/repo",
      summary: "A long enough summary here",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.data.repositoryUrl).toContain("github.com");
  });
  it("task progress + workspace item enums are closed", () => {
    const task = parseWith(projectTaskProgressSchema, { status: "completed" });
    expect(task.ok && task.data.status).toBe("completed");
    expect(parseWith(projectTaskProgressSchema, { status: "done" }).ok).toBe(false);
    expect(parseWith(workspaceItemCreateSchema, { kind: "secret", title: "x" }).ok).toBe(false);
  });
  it("slugify is stable for personal projects", () => {
    expect(slugify("My Cool App! 2026")).toBe("my-cool-app-2026");
    expect(slugify("!!!")).toBe("");
  });
  it("project achievements exist and are not evidence", () => {
    const keys = ACHIEVEMENT_DEFS.map((d) => d.code);
    expect(keys).toContain("first_project");
    expect(keys).toContain("first_project_submission");
  });
});
