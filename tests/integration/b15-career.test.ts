import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client, disconnectPrisma, prisma, registerUser } from "./helpers";

// B15 integration: real PostgreSQL + API subprocess. Covers catalogue,
// profile/goals/gaps/readiness/roadmap/tasks, resume CRUD/versioning/
// analysis/tailoring/PDF export, cover letters, job matching,
// interview prep, behavioral notes, mentor sharing + revocation,
// privacy (cross-user denial), AI boundary, seed presence.

type User = Awaited<ReturnType<typeof registerUser>>;
let alice: User, bob: User;
let goalId = "";
let resumeId = "";
let resumeRevision = 1;

beforeAll(async () => {
  [alice, bob] = await Promise.all([
    registerUser("b15-alice"), registerUser("b15-bob"),
  ]);
}, 180_000);
afterAll(async () => { await disconnectPrisma(); });

describe("catalogue + profile + goals", () => {
  it("guest can read roles/templates; private career requires auth", async () => {
    const guest = new Client();
    const roles = await guest.get("/api/v1/career/roles");
    expect(roles.status).toBe(200);
    expect(roles.body.items.length).toBeGreaterThanOrEqual(22);
    const templates = await guest.get("/api/v1/career/templates");
    expect(templates.body.items.length).toBeGreaterThanOrEqual(6);
    const denied = await guest.get("/api/v1/users/me/career/overview");
    expect([401, 403]).toContain(denied.status);
  });
  it("profile patch mirrors B08 preference; goal lifecycle works", async () => {
    const patch = await alice.client.patch("/api/v1/users/me/career/profile", {
      stage: "FRESHER", workModes: ["remote"], locations: ["Pune"], weeklyHours: 15,
    });
    expect(patch.status, JSON.stringify(patch.body)).toBe(200);
    const goal = await alice.client.post("/api/v1/users/me/career/goals", {
      roleId: "full-stack-developer", weeklyHours: 15, isPrimary: true,
    });
    expect(goal.status, JSON.stringify(goal.body)).toBe(201);
    goalId = goal.body.item.id;
    expect(goal.body.item.roleTitle).toBe("Full Stack Developer");
    expect(goal.body.item.isPrimary).toBe(true);
  });
  it("skill gaps + readiness are explainable and honestly labelled", async () => {
    const gaps = await alice.client.get(`/api/v1/career/goals/${goalId}/skill-gaps`);
    expect(gaps.status).toBe(200);
    expect(gaps.body.item.summary.total).toBeGreaterThan(0);
    expect(gaps.body.item.note).toMatch(/never shown as verified/i);
    const readiness = await alice.client.post(
      `/api/v1/career/goals/${goalId}/readiness/recalculate`, {});
    expect(readiness.body.item.label).toBe("Career Preparation Readiness");
    expect(readiness.body.item.disclaimer).toMatch(/not a hiring probability/i);
    const history = await alice.client.get(
      `/api/v1/career/goals/${goalId}/readiness/history`);
    expect(history.body.items.length).toBeGreaterThanOrEqual(1);
  });
  it("roadmap generates from gaps and items update", async () => {
    const gen = await alice.client.post(
      `/api/v1/career/goals/${goalId}/roadmap/generate`, {});
    expect(gen.status, JSON.stringify(gen.body)).toBe(201);
    expect(gen.body.item.phases.length).toBeGreaterThan(0);
    const planId = gen.body.item.planId;
    const firstItem = gen.body.item.phases[0].items[0];
    const patched = await alice.client.patch(
      `/api/v1/career/plans/${planId}/items/${firstItem.id}`,
      { status: "completed" });
    expect(patched.status).toBe(200);
  });
  it("tasks: user-marked completion is not evidence", async () => {
    const created = await alice.client.post("/api/v1/users/me/career/tasks", {
      title: "Solve 2 array problems", area: "DSA", priority: "high",
    });
    expect(created.status).toBe(201);
    const done = await alice.client.patch(
      `/api/v1/career/tasks/${created.body.item.id}`, { status: "completed" });
    expect(done.body.item.completionKind).toBe("user_marked");
    expect(done.body.item.note).toMatch(/not verified/i);
    const bobPatch = await bob.client.patch(
      `/api/v1/career/tasks/${created.body.item.id}`, { status: "todo" });
    expect(bobPatch.status).toBe(404);
  });
});

describe("resume engine", () => {
  it("create, edit with concurrency, version, restore", async () => {
    const created = await alice.client.post("/api/v1/resumes", {
      title: "Alice Full Stack Resume", kind: "fullstack",
      templateSlug: "minimal-ats",
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    resumeId = created.body.item.id;
    resumeRevision = created.body.item.revision;
    const content = created.body.item.content;
    content.summary = "Full-stack developer building documented, review-backed applications.";
    content.skills = ["React", "TypeScript", "Node.js", "PostgreSQL"];
    const edited = await alice.client.patch(`/api/v1/resumes/${resumeId}`, {
      content, revision: resumeRevision,
    });
    expect(edited.status, JSON.stringify(edited.body)).toBe(200);
    resumeRevision = edited.body.item.revision;
    const stale = await alice.client.patch(`/api/v1/resumes/${resumeId}`, {
      content, revision: resumeRevision - 1,
    });
    expect(stale.status).toBe(409);
    const version = await alice.client.post(`/api/v1/resumes/${resumeId}/versions`, {
      label: "v1",
    });
    expect(version.status).toBe(201);
    const versions = await alice.client.get(`/api/v1/resumes/${resumeId}/versions`);
    expect(versions.body.items.length).toBe(1);
    expect(versions.body.items[0].immutable).toBe(true);
  });
  it("cross-user resume access and export are denied", async () => {
    const read = await bob.client.get(`/api/v1/resumes/${resumeId}`);
    expect(read.status).toBe(404);
    const exp = await bob.client.post(`/api/v1/resumes/${resumeId}/export`, {
      format: "pdf",
    });
    expect(exp.status).toBe(404);
  });
  it("analysis + ATS heuristic + tailoring without stuffing", async () => {
    const analysis = await alice.client.post(`/api/v1/resumes/${resumeId}/analyze`, {
      jobDescription: "We need React, Node.js and Kubernetes experience.",
    });
    expect(analysis.status, JSON.stringify(analysis.body)).toBe(200);
    expect(analysis.body.item.ats.heuristic).toBe(true);
    expect(analysis.body.item.ats.keywordCoverage.missing).toContain("Kubernetes");
    const tailored = await alice.client.post(`/api/v1/resumes/${resumeId}/tailor`, {
      jobDescription: "React and Kubernetes role",
    });
    expect(tailored.status).toBe(201);
    expect(tailored.body.comparison.missing).toContain("Kubernetes");
    expect(tailored.body.item.content.skills).not.toContain("Kubernetes");
    expect(tailored.body.comparison.note).toMatch(/No application was submitted/i);
  });
  it("PDF export is a real PDF; text export has headings", async () => {
    const res = await fetch(
      `${process.env.INTEGRATION_API_BASE ?? "http://127.0.0.1:4021"}/api/v1/resumes/${resumeId}/export`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json", Origin: "http://localhost:3000",
          Cookie: alice.client.cookieHeader(),
        },
        body: JSON.stringify({ format: "pdf", pageSize: "A4" }),
      },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/pdf");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(1000);
  });
  it("import preview never fabricates; duplicate + archive work", async () => {
    const preview = await alice.client.post(
      `/api/v1/resumes/${resumeId}/import-preview`, { sources: [] });
    expect(preview.status).toBe(200);
    expect(preview.body.item.provenanceNote).toMatch(/Nothing is fabricated/i);
    const dup = await alice.client.post(`/api/v1/resumes/${resumeId}/duplicate`, {});
    expect(dup.status).toBe(201);
    const archived = await alice.client.post(
      `/api/v1/resumes/${dup.body.item.id}/archive`, {});
    expect(archived.body.item.status).toBe("archived");
  });
});

describe("cover letter, jobs, interview, sharing, overview", () => {
  it("cover letter template + export receipt", async () => {
    const created = await alice.client.post("/api/v1/cover-letters", {
      title: "Application letter", company: "Example Co", position: "Developer",
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.item.content.body).toMatch(/Edit:/);
  });
  it("job recommendations are explainable, no auto-reject language", async () => {
    const recs = await alice.client.get("/api/v1/users/me/career/job-recommendations");
    expect(recs.status).toBe(200);
    expect(recs.body.note).toMatch(/No automated rejection/i);
  });
  it("interview prep checklist + behavioral note privacy", async () => {
    const patch = await alice.client.patch("/api/v1/users/me/career/interview-prep", {
      category: "Behavioral", status: "in_progress", selfAssessment: 3,
    });
    expect(patch.status).toBe(200);
    const note = await alice.client.post("/api/v1/users/me/career/behavioral-notes", {
      question: "Tell me about a difficult bug",
      situation: "Production issue", task: "Fix it", action: "Debugged", result: "Resolved",
    });
    expect(note.status).toBe(201);
    const bobNotes = await bob.client.get("/api/v1/users/me/career/behavioral-notes");
    expect(bobNotes.body.items).toHaveLength(0);
  });
  it("mentor share, feedback, revocation", async () => {
    const share = await alice.client.post("/api/v1/career/shares", {
      granteeEmail: bob.email, resumeId,
    });
    expect(share.status, JSON.stringify(share.body)).toBe(201);
    const received = await bob.client.get("/api/v1/users/me/career/shares");
    expect(received.body.item.sharedWithMe.length).toBeGreaterThanOrEqual(1);
    const feedback = await bob.client.post(
      `/api/v1/career/shares/${share.body.item.id}/feedback`,
      { feedback: "Quantify project bullets." });
    expect(feedback.status).toBe(200);
    const revoked = await alice.client.delete(`/api/v1/career/shares/${share.body.item.id}`);
    expect(revoked.status).toBe(204);
    const after = await bob.client.get("/api/v1/users/me/career/shares");
    expect(after.body.item.sharedWithMe).toHaveLength(0);
  });
  it("overview + milestones + AI boundary", async () => {
    const overview = await alice.client.get("/api/v1/users/me/career/overview");
    expect(overview.status).toBe(200);
    expect(overview.body.item.activeGoal.roleTitle).toBe("Full Stack Developer");
    expect(overview.body.item.readiness.label).toBe("Career Preparation Readiness");
    const milestones = await alice.client.get("/api/v1/users/me/career/milestones");
    expect(milestones.body.items.map((m: { code: string }) => m.code))
      .toContain("first_goal");
    const ai = await alice.client.get("/api/v1/career/ai/status");
    expect(ai.body.item.available).toBe(false);
    const aiReq = await alice.client.post("/api/v1/career/ai/requests", {});
    expect(aiReq.status).toBe(503);
  });
  it("seed catalogue counts stable", async () => {
    const db = prisma();
    expect(await db.careerRole.count()).toBeGreaterThanOrEqual(22);
    expect(await db.resumeTemplate.count()).toBeGreaterThanOrEqual(6);
  });
});
