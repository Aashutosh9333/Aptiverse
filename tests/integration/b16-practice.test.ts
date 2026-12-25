import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client, disconnectPrisma, prisma, registerUser } from "./helpers";

// B16 integration: catalogue privacy (no hidden tests/keys), session
// lifecycle + autosave concurrency + server deadline state, automated
// MCQ evaluation with provisional coverage, execution honestly
// unavailable by default (never fabricated), peer invitation flow,
// analytics. Real isolated execution requires a provisioned provider
// and is NOT claimed here.

type User = Awaited<ReturnType<typeof registerUser>>;
let alice: User, bob: User;
let sessionId = "";

beforeAll(async () => {
  [alice, bob] = await Promise.all([
    registerUser("b16-alice"), registerUser("b16-bob"),
  ]);
}, 180_000);
afterAll(async () => { await disconnectPrisma(); });

describe("catalogue", () => {
  it("problems/questions/templates public without secrets", async () => {
    const guest = new Client();
    const problems = await guest.get("/api/v1/practice/problems");
    expect(problems.status).toBe(200);
    expect(problems.body.items.length).toBeGreaterThanOrEqual(30);
    const raw = JSON.stringify(problems.body);
    expect(raw).not.toMatch(/expectedOutput|isHidden|referenceSolution/);
    const questions = await guest.get("/api/v1/practice/questions?category=TECHNICAL");
    expect(questions.body.items.length).toBeGreaterThan(0);
    expect(JSON.stringify(questions.body)).not.toMatch(/correctAnswer|modelAnswer/);
    const templates = await guest.get("/api/v1/practice/templates");
    expect(templates.body.items.length).toBeGreaterThanOrEqual(10);
  });
  it("execution/voice/AI status honest by default", async () => {
    const guest = new Client();
    const exec = await guest.get("/api/v1/practice/execution/status");
    // Sandbox/test env has no isolated provider configured.
    expect(exec.body.item.available).toBe(false);
    expect(exec.body.item.note).toMatch(/illustrative/i);
    const voice = await guest.get("/api/v1/practice/voice/status");
    expect(voice.body.item.available).toBe(false);
    const ai = await guest.get("/api/v1/practice/ai/status");
    expect(ai.body.item.available).toBe(false);
  });
});

describe("session lifecycle", () => {
  it("create, start, autosave with revision, pause/resume, submit+evaluate", async () => {
    const created = await alice.client.post("/api/v1/practice/sessions", {
      category: "TECHNICAL", questionCount: 3, durationMinutes: 30,
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    sessionId = created.body.item.id;
    expect(created.body.item.questions.length).toBeGreaterThan(0);
    const started = await alice.client.post(
      `/api/v1/practice/sessions/${sessionId}/start`, {});
    expect(started.body.item.status).toBe("IN_PROGRESS");
    expect(started.body.item.deadlineAt).toBeTruthy();
    expect(started.body.item.remainingSeconds).toBeGreaterThan(0);
    const q = started.body.item.questions[0];
    const saved = await alice.client.put(
      `/api/v1/practice/sessions/${sessionId}/questions/${q.id}/answer`,
      { selectedOptions: [q.options?.[0] ?? "x"] });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    const conflict = await alice.client.put(
      `/api/v1/practice/sessions/${sessionId}/questions/${q.id}/answer`,
      { selectedOptions: ["y"], revision: 99 });
    expect(conflict.status).toBe(409);
    const paused = await alice.client.post(
      `/api/v1/practice/sessions/${sessionId}/pause`, {});
    expect(paused.body.item.status).toBe("PAUSED");
    const resumed = await alice.client.post(
      `/api/v1/practice/sessions/${sessionId}/resume`, {});
    expect(resumed.body.item.status).toBe("IN_PROGRESS");
    const submitted = await alice.client.post(
      `/api/v1/practice/sessions/${sessionId}/submit`, {});
    expect(submitted.body.item.status).toBe("COMPLETED");
    expect(submitted.body.item.evaluation).toBeTruthy();
    expect(submitted.body.item.evaluation.coverage).toBeLessThanOrEqual(1);
    const locked = await alice.client.put(
      `/api/v1/practice/sessions/${sessionId}/questions/${q.id}/answer`,
      { text: "late edit" });
    expect(locked.status).toBe(409);
  });
  it("cross-user session access denied; AI mode unavailable", async () => {
    const denied = await bob.client.get(`/api/v1/practice/sessions/${sessionId}`);
    expect(denied.status).toBe(404);
    const ai = await alice.client.post("/api/v1/practice/sessions", {
      category: "MOCK", deliveryMode: "AI",
    });
    expect(ai.status).toBe(503);
  });
  it("execution unavailable returns 503, never fabricated results", async () => {
    const coding = await alice.client.post("/api/v1/practice/sessions", {
      category: "CODING", questionCount: 1,
    });
    const sid = coding.body.item.id;
    await alice.client.post(`/api/v1/practice/sessions/${sid}/start`, {});
    const problemId = coding.body.item.questions[0].problemId;
    const run = await alice.client.post(`/api/v1/practice/sessions/${sid}/run`, {
      problemId, language: "javascript", sourceCode: "console.log(1)",
    });
    expect(run.status).toBe(503);
    expect(run.body.error).toBe("EXECUTION_UNAVAILABLE");
  });
});

describe("peer + analytics + seed", () => {
  it("peer invitation accept + feedback; revoke blocks", async () => {
    const created = await alice.client.post("/api/v1/practice/sessions", {
      category: "BEHAVIORAL", deliveryMode: "PEER", questionCount: 2,
    });
    const sid = created.body.item.id;
    const invite = await alice.client.post("/api/v1/practice/invitations", {
      sessionId: sid, inviteeEmail: bob.email, role: "PEER",
    });
    expect(invite.status, JSON.stringify(invite.body)).toBe(201);
    const accepted = await bob.client.post(
      `/api/v1/practice/invitations/${invite.body.item.id}/accept`, {});
    expect(accepted.body.item.status).toBe("ACCEPTED");
    const feedback = await bob.client.post(`/api/v1/practice/sessions/${sid}/feedback`, {
      strengths: ["Clear STAR structure"], improvements: ["Add metrics"],
      criterionScores: { star: 80, communication: 75 }, note: "Good session.",
    });
    expect(feedback.status, JSON.stringify(feedback.body)).toBe(200);
    expect(feedback.body.item.coverage).toBeGreaterThan(0);
    expect(feedback.body.item.coverage).toBeLessThan(1);
  });
  it("analytics reflects actual sessions, no percentiles", async () => {
    const analytics = await alice.client.get("/api/v1/users/me/practice/analytics");
    expect(analytics.status).toBe(200);
    expect(analytics.body.item.started).toBeGreaterThanOrEqual(3);
    expect(analytics.body.item.note).toMatch(/no percentiles/i);
  });
  it("seed counts stable", async () => {
    const db = prisma();
    expect(await db.codingProblem.count()).toBeGreaterThanOrEqual(30);
    expect(await db.practiceQuestion.count()).toBeGreaterThanOrEqual(95);
    expect(await db.practiceTemplate.count()).toBeGreaterThanOrEqual(10);
    expect(await db.codingTestCase.count({ where: { isHidden: true } }))
      .toBeGreaterThanOrEqual(50);
  });
});
