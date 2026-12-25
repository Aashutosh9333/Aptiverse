import { afterAll, describe, expect, it } from "vitest";
import {
  Client, disconnectPrisma, prisma, registerUser,
} from "./helpers";

// B09 integration: real PostgreSQL + API subprocess. Roles are granted via
// DB (as an admin would); every workflow step goes through HTTP.
type User = Awaited<ReturnType<typeof registerUser>>;
const suffix = `${Date.now()}`;
const C = "/api/v1/curriculum";
let author: User, reviewer: User, publisher: User, architect: User, learner: User;
let pathId = "", courseId = "", moduleId = "", topicId = "", topicSlug = "";
let reviewId = "";

async function grant(userId: string, role: string) {
  await prisma().curriculumRoleAssignment.upsert({
    where: { userId_role: { userId, role } }, update: {}, create: { userId, role },
  });
}
const doc = (title: string) => ({
  meta: { title, summary: "A test lesson summary.", difficulty: "beginner", estimatedMinutes: 15, tags: ["test"], language: "en" },
  objectives: ["Explain the test concept"], introduction: "Intro",
  blocks: [
    { id: "p1", type: "paragraph", text: "Hello learners." },
    { id: "c1", type: "code", language: "javascript", title: "x.js", code: "console.log(1)", copyable: true },
    { id: "q1", type: "quiz", title: "Check", text: "1+1?", options: ["2", "3"], answer: 0, explanation: "Two." },
    { id: "s1", type: "summary", title: "Summary", items: ["Done"] },
  ],
  summary: ["Done"], skills: ["JavaScript"],
});

afterAll(async () => { await disconnectPrisma(); });

describe("authorization (B09)", () => {
  it("guest 401, learner 403, B03 reviewer role grants nothing", async () => {
    const anon = new Client();
    expect((await anon.get(`${C}/bootstrap`)).status).toBe(401);
    learner = await registerUser("b09-learner");
    expect((await learner.client.get(`${C}/bootstrap`)).status).toBe(403);
    await prisma().user.update({ where: { id: learner.userId }, data: { role: "reviewer" } });
    expect((await learner.client.get(`${C}/bootstrap`)).status).toBe(403);
    await prisma().user.update({ where: { id: learner.userId }, data: { role: "learner" } });
  });
  it("role holders get bootstrap with permissions", async () => {
    author = await registerUser("b09-author");
    reviewer = await registerUser("b09-reviewer");
    publisher = await registerUser("b09-publisher");
    architect = await registerUser("b09-architect");
    await grant(author.userId, "CONTENT_AUTHOR");
    await grant(reviewer.userId, "CONTENT_REVIEWER");
    await grant(publisher.userId, "CONTENT_PUBLISHER");
    await grant(architect.userId, "CURRICULUM_ARCHITECT");
    const boot = await author.client.get(`${C}/bootstrap`);
    expect(boot.status).toBe(200);
    expect(boot.body.item.actor.permissions).toContain("curriculum.lessons.write");
    expect(boot.body.item.actor.permissions).not.toContain("curriculum.publish");
    expect(boot.body.item.totals.paths).toBeGreaterThan(0);
    // Reviewer cannot create content; author cannot publish.
    expect((await reviewer.client.post(`${C}/paths`, { title: "Nope Path" })).status).toBe(403);
  });
});

describe("hierarchy + draft + review + publish (B09)", () => {
  it("architect builds path/course/module/topic; slug conflicts 409", async () => {
    const path = await architect.client.post(`${C}/paths`, {
      title: `B09 Path ${suffix}`, slug: `b09-path-${suffix}`, description: "d",
      objectives: ["Ship it"], skills: ["JavaScript"],
    });
    expect(path.status).toBe(201);
    pathId = path.body.item.id;
    const dup = await architect.client.post(`${C}/paths`, { title: "Dup", slug: `b09-path-${suffix}` });
    expect(dup.status).toBe(409);
    const course = await architect.client.post(`${C}/courses`, { title: `B09 Course ${suffix}`, slug: `b09-course-${suffix}` });
    courseId = course.body.item.id;
    expect((await architect.client.post(`${C}/paths/${pathId}/courses`, { courseId })).status).toBe(201);
    const mod = await architect.client.post(`${C}/modules`, { courseId, title: "Module One" });
    moduleId = mod.body.item.id;
    const topic = await author.client.post(`${C}/topics`, {
      moduleId, title: `B09 Lesson ${suffix}`, slug: `b09-lesson-${suffix}`,
      objectives: ["Explain the test concept"],
    });
    expect(topic.status).toBe(201);
    topicId = topic.body.item.id; topicSlug = topic.body.item.slug;
    // Draft is invisible to learners.
    const anon = new Client();
    expect((await anon.get(`/api/v1/learning/topics/${topicSlug}`)).status).toBe(404);
    expect((await learner.client.post(`/api/v1/lessons/${topicSlug}/complete`)).status).toBe(404);
  });
  it("autosave revision conflict, executable content rejected, quality gate", async () => {
    const draft = await author.client.get(`${C}/topics/${topicId}/draft`);
    expect(draft.status).toBe(200);
    const revision = draft.body.item.revision;
    const saved = await author.client.put(`${C}/topics/${topicId}/draft`, {
      document: doc(`B09 Lesson ${suffix}`), revision,
    });
    expect(saved.status).toBe(200);
    const stale = await author.client.put(`${C}/topics/${topicId}/draft`, {
      document: doc("Stale"), revision,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error).toBe("DRAFT_CONFLICT");
    const evil = doc("Evil");
    (evil.blocks[0] as { text: string }).text = "<script>alert(1)</script>";
    const rejected = await author.client.put(`${C}/topics/${topicId}/draft`, {
      document: evil, revision: saved.body.item.revision,
    });
    expect(rejected.status).toBe(422);
    const validated = await author.client.post(`${C}/topics/${topicId}/validate`);
    expect(validated.body.item.blocking).toBe(0);
    // Another author cannot overwrite this draft.
    const other = await registerUser("b09-other-author");
    await grant(other.userId, "CONTENT_AUTHOR");
    const foreign = await other.client.put(`${C}/topics/${topicId}/draft`, {
      document: doc("Hijack"), revision: saved.body.item.revision,
    });
    expect(foreign.status).toBe(403);
  });
  it("assessment + exercise authoring; private material stays author-only", async () => {
    const assessment = await author.client.post(`${C}/topics/${topicId}/assessments`, {
      title: "Check", passingPercent: 50,
      questions: [
        { kind: "single", prompt: "1+1?", options: ["2", "3"], correct: 0, explanation: "Two." },
        { kind: "code_output", prompt: "Print?", correct: "1", explanation: "One." },
      ],
    });
    expect(assessment.status).toBe(201);
    const exercise = await author.client.post(`${C}/topics/${topicId}/exercises`, {
      title: "Do it", instructions: "Write code", starterCode: "// todo",
      referenceSolution: "SECRET_SOLUTION",
      publicTests: [{ name: "pub", input: "1", expected: "1" }],
      privateTests: [{ name: "priv", input: "SECRET_INPUT", expected: "x" }],
    });
    expect(exercise.status).toBe(201);
  });
  it("review separation: author cannot approve, reviewer approves, publisher publishes", async () => {
    const submitted = await author.client.post(`${C}/reviews`, {
      entityType: "topic", entityId: topicId, assigneeId: reviewer.userId,
    });
    expect(submitted.status).toBe(201);
    reviewId = submitted.body.item.id;
    // Author lacks review permission entirely.
    expect((await author.client.post(`${C}/reviews/${reviewId}/approve`, {})).status).toBe(403);
    const feedback = await reviewer.client.post(`${C}/reviews/${reviewId}/feedback`, {
      text: "Looks good.", blockId: "p1",
    });
    expect(feedback.status).toBe(201);
    const approved = await reviewer.client.post(`${C}/reviews/${reviewId}/approve`, { feedback: "Approved." });
    expect(approved.status).toBe(200);
    // Author cannot publish own lesson.
    expect((await author.client.post(`${C}/topics/${topicId}/publish`, {})).status).toBe(403);
    const published = await publisher.client.post(`${C}/topics/${topicId}/publish`, {});
    expect(published.status).toBe(200);
    expect(published.body.item.versionNumber).toBe(1);
  });
  it("learner sees published lesson without answer keys; grading is server-side", async () => {
    const anon = new Client();
    const lesson = await anon.get(`/api/v1/learning/topics/${topicSlug}`);
    expect(lesson.status).toBe(200);
    const raw = JSON.stringify(lesson.body);
    expect(raw).not.toContain("SECRET_SOLUTION");
    expect(raw).not.toContain("SECRET_INPUT");
    expect(raw).not.toContain('"answer"');
    expect(lesson.body.item.assessment.questions[0].correct).toBeUndefined();
    const assessmentId = lesson.body.item.assessment.id;
    const qids = lesson.body.item.assessment.questions.map((q: { id: string }) => q.id);
    const attempt = await learner.client.post(`/api/v1/learning/assessments/${assessmentId}/attempts`, {
      answers: { [qids[0]]: 0, [qids[1]]: "1" },
    });
    expect(attempt.status).toBe(201);
    expect(attempt.body.item.scorePercent).toBe(100);
    expect(attempt.body.item.passed).toBe(true);
    const exerciseId = lesson.body.item.exercise.id;
    const exAttempt = await learner.client.post(`/api/v1/learning/exercises/${exerciseId}/attempts`, { code: "console.log(1)" });
    expect(exAttempt.status).toBe(201);
    expect(exAttempt.body.item.executed).toBe(false);
    const complete = await learner.client.post(`/api/v1/lessons/${topicSlug}/complete`);
    expect(complete.status).toBe(200);
    expect(complete.body.item.completedVersionNumber).toBe(1);
  });
  it("republish + reorder + archive preserve progress and attempts", async () => {
    // Edit draft -> v2 via review/publish cycle (admin-free path).
    const draft = await author.client.get(`${C}/topics/${topicId}/draft`);
    await author.client.put(`${C}/topics/${topicId}/draft`, {
      document: doc(`B09 Lesson ${suffix} v2`), revision: draft.body.item.revision,
    });
    const submitted = await author.client.post(`${C}/reviews`, { entityType: "topic", entityId: topicId, assigneeId: reviewer.userId });
    await reviewer.client.post(`${C}/reviews/${submitted.body.item.id}/approve`, {});
    const published = await publisher.client.post(`${C}/topics/${topicId}/publish`, {});
    expect(published.body.item.versionNumber).toBe(2);
    const progress = await prisma().topicProgress.findUnique({
      where: { userId_topicId: { userId: learner.userId, topicId } },
    });
    expect(progress.status).toBe("completed");
    expect(progress.completedVersionNumber).toBe(1);
    expect(await prisma().assessmentAttempt.count({ where: { userId: learner.userId } })).toBeGreaterThan(0);
    // Rollback to v1 keeps history.
    const versions = await publisher.client.get(`${C}/topics/${topicId}/versions`);
    const v1 = versions.body.items.find((v: { versionNumber: number }) => v.versionNumber === 1);
    const rolled = await publisher.client.post(`${C}/topics/${topicId}/rollback`, { versionId: v1.id });
    expect(rolled.status).toBe(200);
    // Immutable version trigger.
    await expect(prisma().lessonVersion.update({
      where: { id: v1.id }, data: { document: { hacked: true } },
    })).rejects.toThrow();
    // Audit append-only trigger.
    const auditRow = await prisma().curriculumAuditLog.findFirst({ where: { entityId: topicId } });
    await expect(prisma().curriculumAuditLog.update({
      where: { id: auditRow.id }, data: { action: "tampered" },
    })).rejects.toThrow();
  });
});

describe("structure operations (B09)", () => {
  it("prerequisite cycle rejected; duplicate copies no enrollments", async () => {
    const t2 = await author.client.post(`${C}/topics`, { moduleId, title: `Second ${suffix}`, slug: `b09-second-${suffix}` });
    const secondId = t2.body.item.id;
    expect((await architect.client.post(`${C}/prerequisites`, {
      sourceType: "topic", sourceId: secondId, targetType: "topic", targetId: topicId,
    })).status).toBe(201);
    const cycle = await architect.client.post(`${C}/prerequisites`, {
      sourceType: "topic", sourceId: topicId, targetType: "topic", targetId: secondId,
    });
    expect(cycle.status).toBe(409);
    // Enroll learner in seeded javascript path, duplicate it, no enrollment copy.
    await learner.client.post("/api/v1/courses/javascript/enroll");
    const jsPath = await prisma().learningPath.findUnique({ where: { slug: "javascript" } });
    const dup = await architect.client.post(`${C}/paths/${jsPath.id}/duplicate`, {});
    expect(dup.status).toBe(201);
    expect(await prisma().enrollment.count({ where: { pathId: dup.body.item.id } })).toBe(0);
    // Reorder topics.
    const reorder = await architect.client.post(`${C}/modules/${moduleId}/reorder-topics`, {
      topicIds: [secondId, topicId],
    });
    expect(reorder.status).toBe(200);
    // Archive + restore topic preserves progress row.
    expect((await architect.client.post(`${C}/topics/${topicId}/archive`, {})).status).toBe(200);
    const anon = new Client();
    expect((await anon.get(`/api/v1/learning/topics/${topicSlug}`)).status).toBe(404);
    expect((await architect.client.post(`${C}/topics/${topicId}/restore`, {})).status).toBe(200);
    expect(await prisma().topicProgress.count({ where: { topicId } })).toBeGreaterThan(0);
  });
  it("resources dedupe + unsafe URL rejected; assets private + SVG sanitized", async () => {
    const url = `https://developer.mozilla.org/en-US/docs/Web/JavaScript/${suffix}`;
    const first = await author.client.post(`${C}/resources`, { title: "MDN test", url, type: "Documentation" });
    expect(first.status).toBe(201);
    const again = await author.client.post(`${C}/resources`, { title: "MDN again", url, type: "Documentation" });
    expect(again.body.deduped).toBe(true);
    const unsafe = await author.client.post(`${C}/resources`, { title: "Bad", url: "http://127.0.0.1/admin" });
    expect(unsafe.status).toBe(422);
    const svg = Buffer.from('<svg onload="x()"><script>alert(1)</script><rect width="10" height="10"/></svg>').toString("base64");
    const asset = await author.client.post(`${C}/assets`, {
      title: "Diagram", kind: "image", mimeType: "image/svg+xml",
      altText: "A diagram", contentBase64: svg, visibility: "private",
    });
    expect(asset.status).toBe(201);
    const anon = new Client();
    expect((await anon.get(`${C}/assets/${asset.body.item.id}/content`)).status).toBe(404);
    const own = await author.client.get(`${C}/assets/${asset.body.item.id}/content`);
    expect(own.status).toBe(200);
    expect(String(own.body)).not.toContain("script");
  });
  it("scheduled publishing is operator-processed and idempotent", async () => {
    const topic = await author.client.post(`${C}/topics`, { moduleId, title: `Sched ${suffix}`, slug: `b09-sched-${suffix}` });
    const id = topic.body.item.id;
    const draft = await author.client.get(`${C}/topics/${id}/draft`);
    await author.client.put(`${C}/topics/${id}/draft`, { document: doc(`Sched ${suffix}`), revision: draft.body.item.revision });
    const submitted = await author.client.post(`${C}/reviews`, { entityType: "topic", entityId: id, assigneeId: reviewer.userId });
    await reviewer.client.post(`${C}/reviews/${submitted.body.item.id}/approve`, {});
    const past = await publisher.client.post(`${C}/schedule`, {
      entityType: "topic", entityId: id, scheduledFor: new Date(Date.now() - 1000).toISOString(),
    });
    expect(past.status).toBe(422);
    const scheduled = await publisher.client.post(`${C}/schedule`, {
      entityType: "topic", entityId: id,
      scheduledFor: new Date(Date.now() + 60_000).toISOString(), timezone: "Asia/Kolkata",
    });
    expect(scheduled.status).toBe(201);
    // Move it due in DB (operator time travel for the test), then process.
    await prisma().scheduledPublication.update({
      where: { id: scheduled.body.item.id }, data: { scheduledFor: new Date(Date.now() - 1000) },
    });
    const processed = await publisher.client.post(`${C}/schedule/process-due`, {});
    expect(processed.status).toBe(200);
    const row = await prisma().scheduledPublication.findUnique({ where: { id: scheduled.body.item.id } });
    expect(row.status).toBe("published");
    const again = await publisher.client.post(`${C}/schedule/process-due`, {});
    expect(again.body.item.results.find((r: { id: string }) => r.id === row.id)).toBeUndefined();
  });
  it("analytics actual counts; generate/import/export draft-only, no answer keys", async () => {
    const analytics = await publisher.client.get(`${C}/analytics`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.item.assessment.attempts).toBeGreaterThan(0);
    expect(analytics.body.item.definitions).toContain("null when the denominator is zero");
    const generated = await author.client.post(`${C}/generate`, { topic: `Rust ${suffix}` });
    expect(generated.status).toBe(201);
    expect(generated.body.note).toContain("Simulation");
    const imported = await architect.client.post(`${C}/generate/${generated.body.item.id}/import`, {});
    // Importer must be requester or admin/architect with import permission:
    // architect is not requester, so this is forbidden; author imports.
    if (imported.status === 403) {
      const own = await author.client.post(`${C}/generate/${generated.body.item.id}/import`, {});
      expect(own.status).toBe(201);
      expect(own.body.item.path.editorialStatus).toBe("DRAFT");
    }
    const exported = await publisher.client.get(`${C}/export?entityType=topic&entityId=${topicId}`);
    expect(exported.status).toBe(200);
    expect(JSON.stringify(exported.body)).not.toContain('"answer"');
    const validated = await architect.client.post(`${C}/import/validate`, {
      format: "markdown", content: "# Imported\n\nHello world.", title: "Imported",
    });
    expect(validated.body.item.valid).toBe(true);
    const audit = await architect.client.get(`${C}/audit`);
    expect(audit.status).toBe(403); // architect has no audit permission
  });
  it("seeded published curriculum is learner-visible", async () => {
    const anon = new Client();
    const paths = await anon.get("/api/v1/learning/paths");
    expect(paths.status).toBe(200);
    expect(paths.body.items.some((p: { slug: string }) => p.slug === "javascript")).toBe(true);
    const lesson = await anon.get("/api/v1/learning/topics/closures");
    expect(lesson.status).toBe(200);
    expect(JSON.stringify(lesson.body)).not.toContain("referenceSolution");
    expect(lesson.body.item.assessment).toBeTruthy();
  });
});
