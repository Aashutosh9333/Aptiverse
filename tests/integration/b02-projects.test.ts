import { beforeAll, describe, expect, it } from "vitest";
import { Client, prisma, registerUser } from "./helpers";

// B02: project catalogue + workspace + submission/review/evidence against
// the real API and isolated test DB. Seeded catalogue is reference content;
// all user state is created per-run with unique users.

const ALL_TRUE = Array(10).fill(true) as boolean[];
const ALL_FALSE = Array(10).fill(false) as boolean[];

describe("B02 projects", () => {
  let learner: Client;
  let other: Client;
  let reviewer: Client;
  const stamp = Date.now().toString(36);

  beforeAll(async () => {
    learner = (await registerUser("b02-learner")).client;
    other = (await registerUser("b02-other")).client;
    const reviewerUser = await registerUser("b02-reviewer");
    reviewer = reviewerUser.client;
    await prisma().user.update({
      where: { id: reviewerUser.userId },
      data: { role: "reviewer" },
    });
  });

  it("guest catalogue serves the seeded published projects with counts", async () => {
    const res = await new Client().get("/api/v1/projects?limit=50");
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(9);
    const slugs = res.body.items.map((p: { slug: string }) => p.slug);
    expect(slugs).toContain("task-platform");
    expect(slugs).toContain("portfolio-site");
    const task = res.body.items.find(
      (p: { slug: string }) => p.slug === "task-platform",
    );
    expect(task.milestoneCount).toBe(10);
    expect(task.taskCount).toBe(59);
    expect(task.recommendation.reasons.length).toBeGreaterThan(0);
    expect(res.body.counts.all).toBeGreaterThanOrEqual(9);
    // Personal tabs need auth.
    const mine = await new Client().get("/api/v1/projects?tab=mine");
    expect(mine.status).toBe(401);
  });

  it("catalogue search, filters, sort and pagination are server-side", async () => {
    const search = await new Client().get("/api/v1/projects?q=shortener");
    expect(search.body.items.map((p: { slug: string }) => p.slug)).toContain(
      "url-shortener",
    );
    const beginner = await new Client().get(
      "/api/v1/projects?level=beginner&limit=50",
    );
    expect(
      beginner.body.items.every(
        (p: { level: string }) => p.level === "beginner",
      ),
    ).toBe(true);
    const tech = await new Client().get("/api/v1/projects?tech=React&limit=50");
    expect(tech.body.items.length).toBeGreaterThan(0);
    expect(
      tech.body.items.every((p: { technologies: string[] }) =>
        p.technologies.some((t) => t.toLowerCase() === "react"),
      ),
    ).toBe(true);
    const page2 = await new Client().get("/api/v1/projects?limit=4&page=2");
    expect(page2.body.items).toHaveLength(4);
    expect(page2.body.meta.page).toBe(2);
    const bad = await new Client().get("/api/v1/projects?level=expert");
    expect(bad.status).toBe(422);
    const categories = await new Client().get("/api/v1/projects/categories");
    expect(categories.body.categories.length).toBeGreaterThan(2);
    expect(categories.body.technologies.map((t: { name: string }) => t.name)).toContain("React");
  });

  it("project detail, milestones and resources are public; unknown 404s", async () => {
    const detail = await new Client().get("/api/v1/projects/task-platform");
    expect(detail.status).toBe(200);
    expect(detail.body.item.functionalRequirements.length).toBeGreaterThan(3);
    expect(detail.body.item.skills.length).toBeGreaterThan(0);
    expect(detail.body.item.prerequisiteSkills.length).toBeGreaterThan(0);
    const milestones = await new Client().get(
      "/api/v1/projects/task-platform/milestones",
    );
    expect(milestones.body.items).toHaveLength(10);
    expect(milestones.body.items[0].tasks.length).toBeGreaterThan(0);
    const resources = await new Client().get(
      "/api/v1/projects/task-platform/resources",
    );
    expect(resources.body.items.length).toBeGreaterThanOrEqual(4);
    const missing = await new Client().get("/api/v1/projects/no-such-project");
    expect(missing.status).toBe(404);
    // Guest workspace preview: real structure, zero progress, labelled.
    const ws = await new Client().get(
      "/api/v1/projects/task-platform/workspace",
    );
    expect(ws.status).toBe(200);
    expect(ws.body.item.viewer).toMatchObject({ signedIn: false, enrolled: false });
    expect(ws.body.item.progress.pct).toBe(0);
    expect(ws.body.item.progress.verified).toBe(false);
    expect(ws.body.item.repository.statsAvailable).toBe(false);
    expect(ws.body.item.coach.label).toMatch(/simulation/i);
  });

  it("save/unsave and saved list are owner-scoped", async () => {
    const save = await learner.post("/api/v1/projects/chat-app/save");
    expect(save.status).toBe(201);
    expect(save.body.saved).toBe(true);
    const saved = await learner.get("/api/v1/users/me/saved-projects");
    expect(
      saved.body.items.map((p: { slug: string }) => p.slug),
    ).toContain("chat-app");
    const otherSaved = await other.get("/api/v1/users/me/saved-projects");
    expect(
      otherSaved.body.items.map((p: { slug: string }) => p.slug),
    ).not.toContain("chat-app");
    const unsave = await learner.delete("/api/v1/projects/chat-app/save");
    expect(unsave.body.saved).toBe(false);
    const guestSave = await new Client().post("/api/v1/projects/chat-app/save");
    expect(guestSave.status).toBe(401);
  });

  it("enrollment is duplicate-safe with initial progress and transitions", async () => {
    const first = await learner.post("/api/v1/projects/portfolio-site/enroll");
    expect(first.status).toBe(201);
    expect(first.body.created).toBe(true);
    expect(first.body.workspace.progress.totalRequiredTasks).toBe(15);
    expect(first.body.workspace.progress.pct).toBe(0);
    const again = await learner.post("/api/v1/projects/portfolio-site/enroll");
    expect(again.status).toBe(200);
    expect(again.body.created).toBe(false);
    expect(again.body.item.id).toBe(first.body.item.id);

    const mine = await learner.get("/api/v1/users/me/projects");
    expect(
      mine.body.items.map((p: { slug: string }) => p.slug),
    ).toContain("portfolio-site");

    const paused = await learner.patch(
      "/api/v1/users/me/projects/portfolio-site",
      { status: "paused" },
    );
    expect(paused.body.item.status).toBe("paused");
    const completed = await learner.patch(
      "/api/v1/users/me/projects/portfolio-site",
      { status: "completed" },
    );
    expect(completed.status).toBe(422);
    const resumed = await learner.post("/api/v1/projects/portfolio-site/enroll");
    expect(resumed.body.item.status).toBe("active");
    // Other user has no enrollment here.
    const otherWs = await other.get(
      "/api/v1/users/me/projects/portfolio-site/workspace",
    );
    expect(otherWs.status).toBe(404);
  });

  it("task progress drives server progress, milestone + activity", async () => {
    const ws = await learner.get(
      "/api/v1/users/me/projects/portfolio-site/workspace",
    );
    const firstMilestone = ws.body.item.milestones[0];
    for (const task of firstMilestone.tasks) {
      const res = await learner.patch(
        `/api/v1/users/me/projects/portfolio-site/tasks/${task.id}`,
        { status: "completed" },
      );
      expect(res.status).toBe(200);
    }
    const progress = await learner.get(
      "/api/v1/users/me/projects/portfolio-site/progress",
    );
    expect(progress.body.progress.completedMilestones).toBe(1);
    expect(progress.body.progress.pct).toBeGreaterThan(0);
    expect(progress.body.progress.verified).toBe(false);
    expect(progress.body.progress.note).toMatch(/not verified evidence/i);
    const activity = await learner.get(
      "/api/v1/users/me/projects/portfolio-site/activity",
    );
    const kinds = activity.body.items.map((a: { type: string }) => a.type);
    expect(kinds).toContain("project_enrolled");
    expect(kinds).toContain("project_milestone_completed");
    // Foreign task id is a 404, not a write.
    const foreign = await learner.patch(
      "/api/v1/users/me/projects/portfolio-site/tasks/task-platform-m01-t01",
      { status: "completed" },
    );
    expect(foreign.status).toBe(404);
  });

  it("workspace items CRUD is owner-scoped; repository URL validated", async () => {
    const note = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/items",
      { kind: "note", title: `Decision log ${stamp}` },
    );
    expect(note.status).toBe(201);
    const itemId = note.body.item.id;
    const otherPatch = await other.patch(
      `/api/v1/users/me/projects/portfolio-site/items/${itemId}`,
      { title: "hijack" },
    );
    expect(otherPatch.status).toBe(404);
    const badKind = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/items",
      { kind: "secret", title: "x" },
    );
    expect(badKind.status).toBe(422);
    const badUrl = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/items",
      { kind: "deliverable", title: "x", url: "javascript:alert(1)" },
    );
    expect(badUrl.status).toBe(422);
    const removed = await learner.delete(
      `/api/v1/users/me/projects/portfolio-site/items/${itemId}`,
    );
    expect(removed.status).toBe(204);

    const badRepo = await learner.patch(
      "/api/v1/users/me/projects/portfolio-site/repository",
      { repositoryUrl: "https://gitlab.com/a/b" },
    );
    expect(badRepo.status).toBe(422);
    const repo = await learner.patch(
      "/api/v1/users/me/projects/portfolio-site/repository",
      { repositoryUrl: `https://github.com/b02-${stamp}/portfolio` },
    );
    expect(repo.status).toBe(200);
    expect(repo.body.connected).toBe(true);
    expect(repo.body.statsAvailable).toBe(false);
  });

  it("personal projects are private and excluded from search", async () => {
    const created = await learner.post("/api/v1/projects/personal", {
      title: `Secret Build ${stamp}`,
      description: "My private experiment",
      technologies: ["React"],
    });
    expect(created.status).toBe(201);
    const slug = created.body.item.slug as string;
    expect(created.body.item.visibility).toBe("private");
    const guest = await new Client().get(`/api/v1/projects/${slug}`);
    expect(guest.status).toBe(404);
    const otherView = await other.get(`/api/v1/projects/${slug}`);
    expect(otherView.status).toBe(404);
    const search = await new Client().get(
      `/api/v1/search?q=${encodeURIComponent(`Secret Build ${stamp}`)}&type=project`,
    );
    expect(
      search.body.results.map((r: { id: string }) => r.id),
    ).not.toContain(slug);
    const catalogue = await new Client().get("/api/v1/projects?limit=50");
    expect(
      catalogue.body.items.map((p: { slug: string }) => p.slug),
    ).not.toContain(slug);
  });

  it("search registers published projects with facets", async () => {
    const res = await new Client().get("/api/v1/search?q=task&type=project");
    expect(res.status).toBe(200);
    const hit = res.body.results.find(
      (r: { type: string }) => r.type === "project",
    );
    expect(hit.href).toBe("/projects/task-platform");
    expect(res.body.facets.types.project).toBeGreaterThanOrEqual(1);
    const suggest = await new Client().get(
      "/api/v1/search/suggestions?q=portf",
    );
    expect(
      suggest.body.suggestions.some(
        (s: { type: string }) => s.type === "project",
      ),
    ).toBe(true);
  });

  it("submission eligibility, lock, review cycle and evidence exactly once", async () => {
    // Early submission is rejected with named missing checks.
    const early = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/submission/revisions",
      {
        repositoryUrl: `https://github.com/b02-${stamp}/portfolio`,
        summary: "Trying far too early, honestly.",
      },
    );
    expect(early.status).toBe(422);
    expect(early.body.error).toBe("NOT_ELIGIBLE");
    expect(early.body.details.missing).toContain("milestones");

    // Complete every required task.
    const ws = await learner.get(
      "/api/v1/users/me/projects/portfolio-site/workspace",
    );
    for (const milestone of ws.body.item.milestones) {
      for (const task of milestone.tasks) {
        if (task.required && task.progressStatus !== "completed") {
          const res = await learner.patch(
            `/api/v1/users/me/projects/portfolio-site/tasks/${task.id}`,
            { status: "completed" },
          );
          expect(res.status).toBe(200);
        }
      }
    }
    // Passing test case for the tests check.
    const testCase = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/items",
      { kind: "test_case", title: "Contact form validates email", status: "passed" },
    );
    expect(testCase.status).toBe(201);

    const progress = await learner.get(
      "/api/v1/users/me/projects/portfolio-site/progress",
    );
    expect(progress.body.progress.pct).toBe(100);
    expect(progress.body.progress.verified).toBe(false); // 100% != evidence

    const submit = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/submission/revisions",
      {
        repositoryUrl: `https://github.com/b02-${stamp}/portfolio`,
        deploymentUrl: "https://portfolio.example.com",
        readmeUrl: `https://github.com/b02-${stamp}/portfolio#readme`,
        summary: "Built and deployed my portfolio site end to end.",
      },
    );
    expect(submit.status).toBe(201);
    const submissionId = submit.body.submission.id as string;
    expect(submissionId).toMatch(/^SUB-PRJ-/);
    expect(submit.body.submission.status).toBe("submitted");
    expect(submit.body.submission.revisions).toHaveLength(1);

    // Progress locks while under review; generic endpoint cannot bypass.
    const anyTask = ws.body.item.milestones[0].tasks[0];
    const locked = await learner.patch(
      `/api/v1/users/me/projects/portfolio-site/tasks/${anyTask.id}`,
      { status: "pending" },
    );
    expect(locked.status).toBe(409);
    const bypass = await learner.post(
      `/api/v1/submissions/${submissionId}/revisions`,
      { prUrl: "https://github.com/a/b/pull/1", summary: "bypass attempt here", acSelf: 5 },
    );
    expect(bypass.status).toBe(409);
    expect(bypass.body.error).toBe("PROJECT_SUBMISSION");

    // Learner cannot decide; reviewer requests changes with feedback.
    const selfDecide = await learner.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE },
    );
    expect(selfDecide.status).toBe(403);
    const changes = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      {
        decision: "changes-requested",
        criteria: ALL_FALSE,
        feedback: "Add alt text to project screenshots.",
      },
    );
    expect(changes.status).toBe(200);

    // Changes-requested unlocks progress and allows revision 2 (immutable).
    const revision2 = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/submission/revisions",
      {
        repositoryUrl: `https://github.com/b02-${stamp}/portfolio`,
        deploymentUrl: "https://portfolio.example.com",
        readmeUrl: `https://github.com/b02-${stamp}/portfolio#readme`,
        summary: "Added alt text everywhere and retested the site.",
      },
    );
    expect(revision2.status).toBe(201);
    expect(revision2.body.submission.revisions).toHaveLength(2);
    expect(revision2.body.submission.revisions[0].summary).toMatch(/end to end/);

    const accept = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE, feedback: "Verified." },
    );
    expect(accept.status).toBe(200);

    const state = await learner.get(
      "/api/v1/users/me/projects/portfolio-site/submission",
    );
    expect(state.body.submission.status).toBe("accepted");
    expect(state.body.progress.verified).toBe(true);
    expect(state.body.submission.evidence.id).toMatch(/^EVD-PRJ-/);

    const mine = await learner.get("/api/v1/users/me/projects/portfolio-site");
    expect(mine.body.item.enrollment.status).toBe("completed");
    expect(mine.body.item.progress.verified).toBe(true);

    // Evidence exactly once in DB; second decision cannot duplicate it.
    const evidenceCount = await prisma().skillEvidence.count({
      where: { submissionId },
    });
    expect(evidenceCount).toBe(1);
    const again = await reviewer.post(
      `/api/v1/reviews/${submissionId}/decision`,
      { decision: "accepted", criteria: ALL_TRUE },
    );
    expect(again.status).toBeGreaterThanOrEqual(400);
    expect(
      await prisma().skillEvidence.count({ where: { submissionId } }),
    ).toBe(1);

    // Verified project rejects new revisions.
    const resubmit = await learner.post(
      "/api/v1/users/me/projects/portfolio-site/submission/revisions",
      {
        repositoryUrl: `https://github.com/b02-${stamp}/portfolio`,
        summary: "Trying to resubmit a verified project.",
      },
    );
    expect(resubmit.status).toBe(409);
  });

  it("seed catalogue counts are stable (idempotent reference data)", async () => {
    const projects = await prisma().project.count({
      where: { visibility: "public", status: "published" },
    });
    expect(projects).toBeGreaterThanOrEqual(9);
    const milestones = await prisma().projectMilestone.count({
      where: { project: { visibility: "public" } },
    });
    expect(milestones).toBeGreaterThanOrEqual(76);
  });
});
