import { beforeAll, describe, expect, it } from "vitest";
import { Client, registerUser } from "./helpers";

// Authenticated learning + workspace flows: enroll, lesson, quiz, notes
// (optimistic-lock revision), collections, saved resources, submissions.

describe("learning + workspace", () => {
  let learner: Client;
  let other: Client;
  let resourceId: string;

  beforeAll(async () => {
    learner = (await registerUser("learner")).client;
    other = (await registerUser("other")).client;
    const resources = await new Client().get("/api/v1/resources?limit=1");
    resourceId = resources.body.items[0].id;
    expect(resourceId).toBeTruthy();
  });

  it("enroll is idempotent; non-live path conflicts", async () => {
    const first = await learner.post("/api/v1/courses/javascript/enroll");
    expect(first.status).toBe(201);
    const second = await learner.post("/api/v1/courses/javascript/enroll");
    expect(second.status).toBe(201);
    expect(second.body.item.id).toBe(first.body.item.id);

    const comingSoon = await learner.post("/api/v1/courses/react/enroll");
    expect(comingSoon.status).toBe(409);
    expect(comingSoon.body.error).toBe("PATH_NOT_LIVE");
  });

  it("lesson completion is idempotent", async () => {
    const first = await learner.post("/api/v1/lessons/closures/complete");
    expect(first.status).toBe(200);
    expect(first.body.item.status).toBe("completed");
    const second = await learner.post("/api/v1/lessons/closures/complete");
    expect(second.status).toBe(200);
    expect(second.body.item.id).toBe(first.body.item.id);
  });

  it("quiz scores server-side; invalid answer is 422", async () => {
    const correct = await learner.post("/api/v1/lessons/closures/quiz", {
      answer: "1,2,1",
    });
    expect(correct.status).toBe(201);
    expect(correct.body.correct).toBe(true);

    const incorrect = await learner.post("/api/v1/lessons/closures/quiz", {
      answer: "3,3,3",
    });
    expect(incorrect.status).toBe(201);
    expect(incorrect.body.correct).toBe(false);

    const invalid = await learner.post("/api/v1/lessons/closures/quiz", {});
    expect(invalid.status).toBe(422);
    expect(invalid.body.error).toBe("INVALID_ANSWER");
  });

  it("notes: create, revision-checked patch, conflict, cross-user 404", async () => {
    const created = await learner.post("/api/v1/notes", {
      title: "Closures notes",
      content: { type: "doc" },
      tags: ["js"],
    });
    expect(created.status).toBe(201);
    const note = created.body.item;
    expect(note.revision).toBe(1);

    const patched = await learner.patch(`/api/v1/notes/${note.id}`, {
      title: "Closures notes v2",
      revision: 1,
    });
    expect(patched.status).toBe(200);
    expect(patched.body.item.revision).toBe(2);
    expect(patched.body.item.title).toBe("Closures notes v2");

    // Stale revision must conflict, not silently overwrite.
    const stale = await learner.patch(`/api/v1/notes/${note.id}`, {
      title: "stale write",
      revision: 1,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error).toBe("REVISION_CONFLICT");
    expect(stale.body.currentRevision).toBe(2);

    // Another user cannot see or patch the note (404, not 403: no leak).
    const cross = await other.patch(`/api/v1/notes/${note.id}`, {
      title: "hijack",
      revision: 2,
    });
    expect(cross.status).toBe(404);
    expect(cross.body.error).toBe("NOTE_NOT_FOUND");

    const invalid = await learner.post("/api/v1/notes", { title: "" });
    expect(invalid.status).toBe(422);
    expect(invalid.body.error).toBe("INVALID_NOTE");
  });

  it("collections + resource save", async () => {
    const created = await learner.post("/api/v1/collections", {
      title: "JS deep dives",
    });
    expect(created.status).toBe(201);
    const collectionId = created.body.item.id;

    const added = await learner.post(
      `/api/v1/collections/${collectionId}/resources`,
      { resourceId },
    );
    expect(added.status).toBe(201);
    // Re-adding is idempotent.
    const readded = await learner.post(
      `/api/v1/collections/${collectionId}/resources`,
      { resourceId },
    );
    expect(readded.status).toBe(201);

    const list = await learner.get("/api/v1/collections");
    expect(list.status).toBe(200);
    const mine = list.body.items.find((c: { id: string }) => c.id === collectionId);
    expect(mine).toBeTruthy();
    expect(mine.items).toHaveLength(1);
    expect(mine.items[0].resource.id).toBe(resourceId);

    // Cross-user collection write is 404.
    const cross = await other.post(
      `/api/v1/collections/${collectionId}/resources`,
      { resourceId },
    );
    expect(cross.status).toBe(404);
    expect(cross.body.error).toBe("COLLECTION_NOT_FOUND");

    const saved = await learner.post(`/api/v1/resources/${resourceId}/save`);
    expect(saved.status).toBe(201);
    const savedAgain = await learner.post(
      `/api/v1/resources/${resourceId}/save`,
    );
    expect(savedAgain.status).toBe(201);
  });

  it("resource submission validates URL safety", async () => {
    const malformed = await learner.post("/api/v1/resource-submissions", {
      title: "Bad link",
      url: "not-a-url",
    });
    expect(malformed.status).toBe(422);
    expect(malformed.body.error).toBe("INVALID_SUBMISSION");

    const unsafe = await learner.post("/api/v1/resource-submissions", {
      title: "Local link",
      url: "http://localhost:8080/internal",
    });
    expect(unsafe.status).toBe(422);
    expect(unsafe.body.error).toBe("INVALID_SUBMISSION");

    const ok = await learner.post("/api/v1/resource-submissions", {
      title: `Useful article ${Date.now()}`,
      url: "https://example.com/aptiverse-itest",
    });
    expect(ok.status).toBe(201);
    expect(ok.body.item.url).toBe("https://example.com/aptiverse-itest");
  });

  it("users/me/state hydrates enrolled + completed + notes", async () => {
    const state = await learner.get("/api/v1/users/me/state");
    expect(state.status).toBe(200);
    expect(state.body.enrolled).toContain("javascript");
    expect(state.body.completedLessons).toContain("closures");
    expect(state.body.notes.length).toBeGreaterThanOrEqual(1);
    expect(state.body.collections.length).toBeGreaterThanOrEqual(1);
  });
});
