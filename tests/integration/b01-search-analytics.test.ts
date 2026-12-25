import { beforeAll, describe, expect, it } from "vitest";
import { Client, prisma, registerUser } from "./helpers";

// B01: global search (FTS, privacy, history/trending) + learning analytics
// (activity recording, streaks, goals, achievements) against the real API
// and isolated test DB.

describe("B01 search", () => {
  let learner: Client;
  let other: Client;
  const stamp = Date.now().toString(36);

  beforeAll(async () => {
    learner = (await registerUser("b01-learner")).client;
    other = (await registerUser("b01-other")).client;
  });

  it("guest search finds real entities with facets and valid hrefs", async () => {
    const res = await new Client().get("/api/v1/search?q=closures");
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(2);
    const topic = res.body.results.find(
      (r: { type: string }) => r.type === "topic",
    );
    expect(topic.title).toContain("Closures");
    expect(topic.href).toBe("/learn/javascript/closures");
    expect(res.body.facets.types.topic).toBeGreaterThanOrEqual(1);
    // Exact-ish title match outranks description-only match.
    expect(res.body.results[0].type).toBe("topic");
  });

  it("browse mode, type filter, sort and pagination are bounded", async () => {
    const browse = await new Client().get("/api/v1/search?limit=5&page=1");
    expect(browse.status).toBe(200);
    expect(browse.body.results).toHaveLength(5);
    expect(browse.body.meta.total).toBeGreaterThan(20);

    const resources = await new Client().get(
      "/api/v1/search?type=resource&sort=title&limit=50",
    );
    expect(
      resources.body.results.every(
        (r: { type: string }) => r.type === "resource",
      ),
    ).toBe(true);
    const titles = resources.body.results.map((r: { title: string }) => r.title);
    expect([...titles].sort()).toEqual(titles);

    const bad = await new Client().get("/api/v1/search?limit=51");
    expect(bad.status).toBe(422);
    expect(bad.body.error).toBe("INVALID_SEARCH");
    const badType = await new Client().get("/api/v1/search?types=bogus-type");
    expect(badType.status).toBe(422);
  });

  it("tech/level/source filters use real values", async () => {
    const react = await new Client().get("/api/v1/search?tech=React&limit=50");
    expect(react.status).toBe(200);
    expect(
      react.body.results.some(
        (r: { type: string; title: string }) =>
          r.type === "resource" && r.title === "Learn React",
      ),
    ).toBe(true);
    const cats = await new Client().get("/api/v1/search/categories");
    expect(cats.body.techs).toContain("React");
    expect(cats.body.sources).toContain("Aptiverse");
    expect(cats.body.types.find((t: { type: string }) => t.type === "note").count).toBe(0);
  });

  it("private notes are owner-only; personal filters need auth", async () => {
    const secretTitle = `B01SecretNote${stamp}`;
    const created = await learner.post("/api/v1/notes", {
      title: secretTitle,
      content: { type: "doc" },
      tags: ["b01"],
    });
    expect(created.status).toBe(201);

    const mine = await learner.get(`/api/v1/search?q=${secretTitle}`);
    expect(
      mine.body.results.some((r: { type: string }) => r.type === "note"),
    ).toBe(true);

    const theirs = await other.get(`/api/v1/search?q=${secretTitle}`);
    expect(theirs.body.results).toHaveLength(0);
    expect(theirs.body.facets.types.note).toBe(0);

    const guest = await new Client().get(`/api/v1/search?q=${secretTitle}`);
    expect(guest.body.results).toHaveLength(0);

    const personalGuest = await new Client().get(
      "/api/v1/search?personal=saved",
    );
    expect(personalGuest.status).toBe(401);

    const workspace = await learner.get(
      `/api/v1/search?q=${secretTitle}&personal=workspace`,
    );
    expect(workspace.body.results).toHaveLength(1);
    expect(workspace.body.results[0].type).toBe("note");
  });

  it("SQL-injection-shaped queries are inert", async () => {
    const res = await new Client().get(
      `/api/v1/search?q=${encodeURIComponent("'; DROP TABLE \"User\";--")}`,
    );
    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(0);
    const health = await new Client().get("/api/v1/health/db");
    expect(health.status).toBe(200);
  });

  it("history is intentional, private, deletable; trending needs threshold", async () => {
    const q = `b01trend${stamp}`;
    // GET search must not record history.
    await learner.get(`/api/v1/search?q=${q}`);
    let history = await learner.get("/api/v1/search/history");
    expect(
      history.body.items.some((h: { query: string }) => h.query === q),
    ).toBe(false);

    const recorded = await learner.post("/api/v1/search/history", {
      query: q,
      resultCount: 0,
    });
    expect(recorded.status).toBe(201);
    history = await learner.get("/api/v1/search/history");
    const entry = history.body.items.find(
      (h: { query: string }) => h.query === q,
    );
    expect(entry).toBeTruthy();

    // Other user cannot see or delete it.
    const otherHistory = await other.get("/api/v1/search/history");
    expect(
      otherHistory.body.items.some((h: { query: string }) => h.query === q),
    ).toBe(false);
    const crossDelete = await other.delete(`/api/v1/search/history/${entry.id}`);
    expect(crossDelete.status).toBe(404);

    // One intentional search is below the trending threshold (3).
    let trending = await new Client().get("/api/v1/search/trending");
    expect(
      trending.body.items.some((t: { query: string }) => t.query === q),
    ).toBe(false);
    await learner.post("/api/v1/search/history", { query: q });
    await other.post("/api/v1/search/history", { query: q });
    trending = await new Client().get("/api/v1/search/trending");
    expect(
      trending.body.items.some((t: { query: string }) => t.query === q),
    ).toBe(true);

    // Suggestions include own history prefix.
    const suggestions = await learner.get(
      `/api/v1/search/suggestions?q=${q.slice(0, 6)}`,
    );
    expect(
      suggestions.body.history.some((h: { query: string }) => h.query === q),
    ).toBe(true);

    const deleted = await learner.delete(`/api/v1/search/history/${entry.id}`);
    expect(deleted.status).toBe(204);
    const cleared = await learner.delete("/api/v1/search/history");
    expect(cleared.status).toBe(200);
    history = await learner.get("/api/v1/search/history");
    expect(history.body.items).toHaveLength(0);
  });
});

describe("B01 analytics, activity, goals, achievements", () => {
  let learner: Client;
  let other: Client;

  beforeAll(async () => {
    learner = (await registerUser("b01-analytics")).client;
    other = (await registerUser("b01-analytics-other")).client;
  });

  it("analytics require auth and validate range/timezone", async () => {
    const guest = await new Client().get("/api/v1/analytics/me/overview");
    expect(guest.status).toBe(401);
    const badDays = await learner.get("/api/v1/analytics/me/overview?days=400");
    expect(badDays.status).toBe(422);
    expect(badDays.body.error).toBe("INVALID_RANGE");
    const badTz = await learner.get(
      "/api/v1/analytics/me/streak?tz=Mars/Olympus",
    );
    expect(badTz.status).toBe(422);
    expect(badTz.body.error).toBe("INVALID_TIMEZONE");
  });

  it("verified operations record idempotent activity; overview is real", async () => {
    await learner.post("/api/v1/courses/javascript/enroll");
    await learner.post("/api/v1/courses/javascript/enroll"); // retry: no dup
    await learner.post("/api/v1/lessons/closures/complete");
    await learner.post("/api/v1/lessons/closures/complete"); // retry: no dup
    const quiz = await learner.post("/api/v1/lessons/closures/quiz", {
      answer: "1,2,1",
    });
    expect(quiz.body.correct).toBe(true);

    const activity = await learner.get(
      "/api/v1/analytics/me/activity?days=30&tz=Asia/Kolkata",
    );
    expect(activity.status).toBe(200);
    expect(activity.body.series).toHaveLength(30);
    expect(activity.body.byType.course_enrolled).toBe(1);
    expect(activity.body.byType.lesson_completed).toBe(1);
    expect(activity.body.byType.quiz_attempted).toBe(1);
    expect(activity.body.totalInRange).toBe(3);

    const overview = await learner.get(
      "/api/v1/analytics/me/overview?days=30&tz=Asia/Kolkata",
    );
    expect(overview.body.enrollments).toBe(1);
    expect(overview.body.completedLessons).toBe(1);
    expect(overview.body.enrolledLessons).toBeGreaterThanOrEqual(5);
    expect(overview.body.streak.currentStreak).toBe(1);
    // Learning time: explicit unavailable, never invented.
    expect(overview.body.learningTime.available).toBe(false);
    expect(overview.body.learningTime.measuredSeconds).toBeNull();

    const courses = await learner.get("/api/v1/analytics/me/courses");
    const js = courses.body.items.find(
      (c: { slug: string }) => c.slug === "javascript",
    );
    expect(js.completedLessons).toBe(1);
    expect(js.nextLesson).toBeTruthy();
    expect(js.pct).toBeGreaterThan(0);

    const quizzes = await learner.get("/api/v1/analytics/me/quizzes?days=30");
    expect(quizzes.body.attempts).toBe(1);
    expect(quizzes.body.accuracyPct).toBe(100);

    const streak = await learner.get(
      "/api/v1/analytics/me/streak?tz=Asia/Kolkata",
    );
    expect(streak.body.currentStreak).toBe(1);
    expect(streak.body.timezone).toBe("Asia/Kolkata");

    const time = await learner.get("/api/v1/analytics/me/learning-time?days=30");
    expect(time.body.available).toBe(false);
    expect(time.body.note).toContain("not tracked");
  });

  it("achievements unlock deterministically and are not evidence", async () => {
    const res = await learner.get("/api/v1/analytics/me/achievements");
    const byCode = Object.fromEntries(
      res.body.items.map((a: { code: string; earned: boolean }) => [
        a.code,
        a.earned,
      ]),
    );
    expect(byCode.first_enrollment).toBe(true);
    expect(byCode.first_lesson).toBe(true);
    expect(byCode.first_quiz).toBe(true);
    expect(byCode.first_evidence).toBe(false);
    // Re-evaluation is idempotent (no duplicate rows).
    const again = await learner.get("/api/v1/analytics/me/achievements");
    expect(
      again.body.items.filter((a: { earned: boolean }) => a.earned),
    ).toHaveLength(
      res.body.items.filter((a: { earned: boolean }) => a.earned).length,
    );
  });

  it("goals CRUD with server progress and ownership", async () => {
    const created = await learner.post("/api/v1/goals", {
      title: "Complete 2 lessons",
      metricType: "lessons",
      targetValue: 2,
    });
    expect(created.status).toBe(201);
    const goal = created.body.item;
    // Progress counts activity since goal creation (0 so far for this goal).
    expect(goal.progress.current).toBe(0);
    expect(goal.progress.pct).toBe(0);

    await learner.post("/api/v1/lessons/fundamentals/complete");
    const progress = await learner.get(`/api/v1/goals/${goal.id}/progress`);
    expect(progress.body.item.progress.current).toBe(1);
    expect(progress.body.item.progress.pct).toBe(50);

    const patched = await learner.patch(`/api/v1/goals/${goal.id}`, {
      targetValue: 1,
    });
    expect(patched.body.item.progress.pct).toBe(100);
    expect(patched.body.item.progress.derivedStatus).toBe("completed");

    const cross = await other.patch(`/api/v1/goals/${goal.id}`, {
      title: "Hijacked goal title",
    });
    expect(cross.status).toBe(404);
    const crossDelete = await other.delete(`/api/v1/goals/${goal.id}`);
    expect(crossDelete.status).toBe(404);

    const invalid = await learner.post("/api/v1/goals", {
      title: "x",
      targetValue: -1,
    });
    expect(invalid.status).toBe(422);
    expect(invalid.body.error).toBe("INVALID_GOAL");

    const timeGoal = await learner.post("/api/v1/goals", {
      title: "Study 10 hours",
      metricType: "learning_time",
      targetValue: 10,
    });
    expect(timeGoal.body.item.progress.available).toBe(false);
    expect(timeGoal.body.item.progress.pct).toBeNull();

    const deleted = await learner.delete(`/api/v1/goals/${goal.id}`);
    expect(deleted.status).toBe(204);
    const list = await learner.get("/api/v1/goals");
    expect(
      list.body.items.some((g: { id: string }) => g.id === goal.id),
    ).toBe(false);
  });

  it("contributions + skills reflect claim activity (exposure, not verified)", async () => {
    const tasks = await new Client().get("/api/v1/tasks?limit=1");
    const taskId = tasks.body.items[0].id as string;
    const claim = await learner.post(`/api/v1/tasks/${taskId}/claim`);
    expect([201, 409]).toContain(claim.status);

    const contributions = await learner.get(
      "/api/v1/analytics/me/contributions?days=30",
    );
    expect(contributions.body.claims).toBeGreaterThanOrEqual(1);

    const skills = await learner.get("/api/v1/analytics/me/skills");
    expect(skills.body.items.length).toBeGreaterThan(0);
    for (const s of skills.body.items) {
      expect(s.coveragePct).toBeGreaterThanOrEqual(0);
      expect(s.coveragePct).toBeLessThanOrEqual(100);
      if (s.evidence === 0) expect(s.verified).toBe(false);
    }

    // Activity rows exist in DB with idempotency keys (no client creation).
    const db = prisma();
    const count = await db.learningActivity.count({
      where: { type: "task_claimed" },
    });
    expect(count).toBeGreaterThanOrEqual(1);
  });
});
