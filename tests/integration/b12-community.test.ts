import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  Client,
  disconnectPrisma,
  prisma,
  registerUser,
} from "./helpers";

// B12 integration: real PostgreSQL + API subprocess. Six modes, draft
// privacy, exact reputation transitions, accepted-answer rules, poll
// dedupe/close, moderator actions, B10 report reuse, FTS published-only,
// seed state (global setup seeds twice, proving idempotency at boot).

type User = Awaited<ReturnType<typeof registerUser>>;
const B = "/api/v1/community";
const stamp = Date.now();
let author: User, answerer: User, voter: User, moderator: User, plain: User;
let threadId = "";
let threadSlug = "";
let answerId = "";
let secondAnswerId = "";

async function grant(userId: string, roleKey: string) {
  const db = prisma();
  const role = await db.platformRole.findUnique({ where: { key: roleKey } });
  expect(role, `seeded role ${roleKey}`).toBeTruthy();
  const existing = await db.platformRoleAssignment.findFirst({
    where: { userId, roleId: role.id, revokedAt: null },
  });
  if (!existing) {
    await db.platformRoleAssignment.create({
      data: { userId, roleId: role.id, reason: "B12 integration test grant" },
    });
  }
}

beforeAll(async () => {
  [author, answerer, voter, moderator, plain] = await Promise.all([
    registerUser("b12-author"),
    registerUser("b12-answerer"),
    registerUser("b12-voter"),
    registerUser("b12-mod"),
    registerUser("b12-plain"),
  ]);
  await grant(moderator.userId, "MODERATOR");
}, 180_000);

afterAll(async () => {
  await disconnectPrisma();
});

describe("public reads + seed state", () => {
  it("13 categories, tags, overview and feed serve seeded content", async () => {
    const guest = new Client();
    const categories = await guest.get(`${B}/categories`);
    expect(categories.status).toBe(200);
    expect(categories.body.categories).toHaveLength(13);
    const tags = await guest.get(`${B}/tags?q=type`);
    expect(tags.body.tags.some((t: { slug: string }) => t.slug === "typescript")).toBe(true);
    const overview = await guest.get(`${B}/overview`);
    expect(overview.status).toBe(200);
    expect(overview.body.stats.threads).toBeGreaterThanOrEqual(8);
    expect(overview.body.stats.questions).toBeGreaterThanOrEqual(2);
    expect(overview.body.stats.acceptedAnswers).toBeGreaterThanOrEqual(1);
    expect(overview.body.trending.length).toBeGreaterThan(0);
    expect(overview.body.categories).toHaveLength(13);
    const feed = await guest.get(`${B}/feed?tab=latest&limit=20`);
    expect(feed.status).toBe(200);
    const types = new Set(feed.body.threads.map((t: { type: string }) => t.type));
    for (const mode of ["question", "discussion", "article", "showcase", "code-feedback", "resource"]) {
      expect(types.has(mode), `seeded mode ${mode}`).toBe(true);
    }
    // Announcement is a pinned discussion, never a seventh mode.
    const announcement = feed.body.threads.find(
      (t: { announcement: boolean }) => t.announcement,
    );
    expect(announcement?.type).toBe("discussion");
    expect(announcement?.pinned).toBe(true);
    // Seed idempotency: global setup seeded twice; counts stay exact.
    expect(await prisma().discussionCategory.count()).toBe(14);
    expect(await prisma().platformPermission.count()).toBe(68);
  });

  it("guests cannot participate; poll/announcement are rejected as modes", async () => {
    const guest = new Client();
    const payload = {
      type: "question",
      title: `B12 guest question ${stamp}`,
      body: "Guests must not be able to create this.",
      categorySlug: "javascript",
      tagSlugs: ["javascript"],
    };
    expect((await guest.post(`${B}/threads`, payload)).status).toBe(401);
    for (const type of ["poll", "announcement"]) {
      const res = await author.client.post(`${B}/threads`, { ...payload, type });
      expect(res.status, type).toBe(422);
    }
    expect((await guest.get(`${B}/feed?tab=following`)).status).toBe(401);
    expect((await guest.get(`${B}/feed?tab=saved`)).status).toBe(401);
  });
});

describe("thread lifecycle + draft privacy + search", () => {
  it("draft is author-only and unsearchable; publish makes it public", async () => {
    const unique = `zzb12draft${stamp}`;
    const created = await author.client.post(`${B}/threads`, {
      type: "question",
      title: `B12 draft ${unique} how do closures capture variables?`,
      body: `Draft body mentioning ${unique} and closure capture semantics in detail.`,
      categorySlug: "javascript",
      tagSlugs: ["javascript", "closures"],
      draft: true,
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.thread.status).toBe("draft");
    const draftId = created.body.thread.id;
    expect((await new Client().get(`${B}/threads/${draftId}`)).status).toBe(404);
    expect((await plain.client.get(`${B}/threads/${draftId}`)).status).toBe(404);
    expect((await author.client.get(`${B}/threads/${draftId}`)).status).toBe(200);
    const searchDraft = await new Client().get(`${B}/search?q=${unique}`);
    expect(searchDraft.body.results).toHaveLength(0);
    const published = await author.client.post(`${B}/threads/${draftId}/publish`);
    expect(published.status, JSON.stringify(published.body)).toBe(200);
    expect(published.body.thread.status).toBe("published");
    threadId = draftId;
    threadSlug = published.body.thread.slug;
    const searchPub = await new Client().get(`${B}/search?q=${unique}`);
    expect(searchPub.body.results.some((t: { id: string }) => t.id === threadId)).toBe(true);
    // B01 global search includes the discussion type, published only.
    const global = await plain.client.get(
      `/api/v1/search?q=${unique}&types=discussion`,
    );
    expect(global.status).toBe(200);
    expect(JSON.stringify(global.body)).toContain("discussion");
    // Creating a discussion earns 0 reputation.
    const stats = await author.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(0);
    expect(stats.body.discussions).toBeGreaterThanOrEqual(1);
  });

  it("edit creates revision history; history is readable", async () => {
    const edited = await author.client.patch(`${B}/threads/${threadId}`, {
      body: "Edited body: closures capture variables, not values, with examples.",
      editReason: "Clarify the question",
    });
    expect(edited.status, JSON.stringify(edited.body)).toBe(200);
    const history = await new Client().get(`${B}/threads/${threadId}/history`);
    expect(history.status).toBe(200);
    expect(history.body.revisions.length).toBeGreaterThanOrEqual(2);
    expect(history.body.revisions.at(-1).editReason).toBe("Clarify the question");
    const bySlug = await new Client().get(`${B}/threads/${threadSlug}`);
    expect(bySlug.status).toBe(200);
    expect(bySlug.body.thread.id).toBe(threadId);
    expect(Array.isArray(bySlug.body.posts)).toBe(true);
    expect(Array.isArray(bySlug.body.related)).toBe(true);
  });
});

describe("answers, accepted answer, exact reputation", () => {
  it("answer + nested reply; submitting earns 0", async () => {
    const answer = await answerer.client.post(`${B}/threads/${threadId}/posts`, {
      body: "Closures capture the variable binding itself, so later assignments are visible.",
      kind: "answer",
    });
    expect(answer.status, JSON.stringify(answer.body)).toBe(201);
    answerId = answer.body.post.id;
    expect(answer.body.post.kind).toBe("ANSWER");
    const reply = await author.client.post(`${B}/threads/${threadId}/posts`, {
      body: "That matches the counter example, thank you.",
      parentPostId: answerId,
      kind: "reply",
    });
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    expect(reply.body.post.kind).toBe("COMMENT");
    expect(reply.body.post.parentPostId).toBe(answerId);
    const second = await plain.client.post(`${B}/threads/${threadId}/posts`, {
      body: "Another angle: each factory call creates a fresh environment.",
      kind: "ANSWER",
    });
    secondAnswerId = second.body.post.id;
    const stats = await answerer.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(0);
    expect(stats.body.answers).toBe(1);
  });

  it("vote dedupe, flip and removal reverse reputation exactly; self-vote refused", async () => {
    expect(
      (await answerer.client.put(`${B}/posts/${answerId}/vote`, { value: 1 })).status,
    ).toBe(403);
    const up = await voter.client.put(`${B}/posts/${answerId}/vote`, { value: 1 });
    expect(up.body).toEqual({ score: 1, myVote: 1 });
    const dupe = await voter.client.put(`${B}/posts/${answerId}/vote`, { value: 1 });
    expect(dupe.body).toEqual({ score: 1, myVote: 1 });
    let stats = await answerer.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(2); // upvote received +2, deduped
    const flip = await voter.client.put(`${B}/posts/${answerId}/vote`, { value: -1 });
    expect(flip.body).toEqual({ score: -1, myVote: -1 });
    stats = await answerer.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(-1); // downvote received -1
    const removed = await voter.client.delete(`${B}/posts/${answerId}/vote`);
    expect(removed.body).toEqual({ score: 0, myVote: 0 });
    stats = await answerer.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(0); // downvote removed +1
    await voter.client.put(`${B}/posts/${answerId}/vote`, { value: 1 });
    stats = await answerer.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(2);
    // Thread vote: author +2; self-vote refused.
    expect(
      (await author.client.put(`${B}/threads/${threadId}/vote`, { value: 1 })).status,
    ).toBe(403);
    await answerer.client.put(`${B}/threads/${threadId}/vote`, { value: 1 });
    const authorStats = await author.client.get(`${B}/me/stats`);
    expect(authorStats.body.reputation).toBe(2);
  });

  it("accepted: same-thread only, one at a time, +10 then -10 on removal", async () => {
    // Answer from another thread must be rejected.
    const other = await plain.client.post(`${B}/threads`, {
      type: "discussion",
      title: `B12 other thread ${stamp} for accepted validation`,
      body: "A separate discussion used to prove same-thread validation.",
      categorySlug: "general-discussion",
      tagSlugs: [],
    });
    const foreign = await author.client.put(
      `${B}/threads/${threadId}/accepted-answer`,
      { postId: secondAnswerId },
    );
    expect(foreign.status).toBe(200); // same thread: ok, plain +10
    let plainStats = await plain.client.get(`${B}/me/stats`);
    expect(plainStats.body.reputation).toBe(10);
    expect(plainStats.body.acceptedAnswers).toBe(1);
    // Non-author cannot accept.
    expect(
      (await voter.client.put(`${B}/threads/${threadId}/accepted-answer`, { postId: answerId })).status,
    ).toBe(403);
    // Switching acceptance reverses the first +10 and grants the second.
    const switched = await author.client.put(
      `${B}/threads/${threadId}/accepted-answer`,
      { postId: answerId },
    );
    expect(switched.body.acceptedPostId).toBe(answerId);
    plainStats = await plain.client.get(`${B}/me/stats`);
    expect(plainStats.body.reputation).toBe(0);
    let stats = await answerer.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(12); // +2 vote, +10 accepted
    expect(stats.body.acceptedAnswers).toBe(1);
    // Foreign post id (from the other thread's author post) rejected:
    const foreignPost = await voter.client.post(
      `${B}/threads/${other.body.thread.id}/posts`,
      { body: "Foreign answer body for validation.", kind: "ANSWER" },
    );
    const rejected = await author.client.put(
      `${B}/threads/${threadId}/accepted-answer`,
      { postId: foreignPost.body.post.id },
    );
    expect(rejected.status).toBe(422);
    // Removal reverses exactly -10.
    const cleared = await author.client.delete(
      `${B}/threads/${threadId}/accepted-answer`,
    );
    expect(cleared.body.acceptedPostId).toBeNull();
    stats = await answerer.client.get(`${B}/me/stats`);
    expect(stats.body.reputation).toBe(2);
    // Ledger is append-only at DB level.
    const event = await prisma().communityReputationEvent.findFirst({
      where: { userId: answerer.userId },
    });
    await expect(
      prisma().communityReputationEvent.delete({ where: { id: event.id } }),
    ).rejects.toThrow();
  });
});

describe("polls, bookmarks, follows, subscriptions", () => {
  it("poll vote dedupe/replace, single-selection, close blocks voting", async () => {
    const created = await author.client.post(`${B}/threads`, {
      type: "discussion",
      title: `B12 poll thread ${stamp} architecture defaults`,
      body: "Which default architecture do you start with, and why?",
      categorySlug: "system-design",
      tagSlugs: ["architecture"],
      poll: {
        question: "Default starting architecture?",
        options: ["Modular monolith", "Microservices"],
        selectionMode: "single",
      },
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const pollThreadId = created.body.thread.id;
    const detail = await voter.client.get(`${B}/threads/${pollThreadId}`);
    const poll = detail.body.poll;
    expect(poll.options).toHaveLength(2);
    const [first, second] = poll.options;
    const voted = await voter.client.put(`${B}/polls/${poll.id}/vote`, {
      optionIds: [first.id],
    });
    expect(voted.body.poll.totalVotes).toBe(1);
    expect(voted.body.poll.myOptionIds).toEqual([first.id]);
    const revoted = await voter.client.put(`${B}/polls/${poll.id}/vote`, {
      optionIds: [second.id],
    });
    expect(revoted.body.poll.totalVotes).toBe(1); // replaced, not doubled
    expect(revoted.body.poll.options.find((o: { id: string }) => o.id === second.id).votes).toBe(1);
    const multi = await voter.client.put(`${B}/polls/${poll.id}/vote`, {
      optionIds: [first.id, second.id],
    });
    expect(multi.status).toBe(422);
    const closed = await author.client.post(`${B}/polls/${poll.id}/close`);
    expect(closed.body.poll.closed).toBe(true);
    const afterClose = await plain.client.put(`${B}/polls/${poll.id}/vote`, {
      optionIds: [first.id],
    });
    expect(afterClose.status).toBe(409);
  });

  it("bookmark/follow/subscription round-trips incl. answers level + aliases", async () => {
    expect((await voter.client.post(`${B}/threads/${threadId}/bookmark`)).body.bookmarked).toBe(true);
    const bookmarks = await voter.client.get(`${B}/me/bookmarks`);
    expect(bookmarks.body.threads.some((t: { id: string }) => t.id === threadId)).toBe(true);
    const sub = await voter.client.post(`${B}/threads/${threadId}/subscription`, {
      level: "answers",
    });
    expect(sub.body.level).toBe("answers");
    const alias = await voter.client.post(`${B}/threads/${threadId}/subscription`, {
      level: "ALL_ACTIVITY",
    });
    expect(alias.body.level).toBe("all");
    expect((await voter.client.post(`${B}/tags/typescript/follow`)).body.following).toBe(true);
    expect(
      (await voter.client.post(`${B}/users/${answerer.userId}/follow`)).body.following,
    ).toBe(true);
    expect(
      (await voter.client.post(`${B}/users/${voter.userId}/follow`)).status,
    ).toBe(422); // self-follow
    const following = await voter.client.get(`${B}/me/following`);
    expect(following.body.tags.some((t: { slug: string }) => t.slug === "typescript")).toBe(true);
    expect(following.body.users.some((u: { id: string }) => u.id === answerer.userId)).toBe(true);
    const feed = await voter.client.get(`${B}/feed?tab=saved`);
    expect(feed.body.threads.some((t: { id: string }) => t.id === threadId)).toBe(true);
    expect((await voter.client.delete(`${B}/threads/${threadId}/bookmark`)).body.bookmarked).toBe(false);
  });
});

describe("moderation + reports + analytics", () => {
  it("plain users cannot moderate; moderator lock blocks posts, pin announces", async () => {
    expect((await plain.client.post(`${B}/threads/${threadId}/lock`, {})).status).toBe(403);
    const locked = await moderator.client.post(`${B}/threads/${threadId}/lock`, {
      reason: "Cooling down",
    });
    expect(locked.status, JSON.stringify(locked.body)).toBe(200);
    expect(locked.body.thread.locked).toBe(true);
    const blocked = await plain.client.post(`${B}/threads/${threadId}/posts`, {
      body: "Posting into a locked thread must fail.",
      kind: "COMMENT",
    });
    expect(blocked.status).toBe(409);
    await moderator.client.post(`${B}/threads/${threadId}/unlock`, {});
    const pinned = await moderator.client.post(`${B}/threads/${threadId}/pin`, {
      announcement: true,
    });
    expect(pinned.body.thread.pinned).toBe(true);
    expect(pinned.body.thread.announcement).toBe(true);
    expect(pinned.body.thread.type).toBe("question"); // flag, not a mode
    await moderator.client.post(`${B}/threads/${threadId}/unpin`, {});
  });

  it("moderator removes and restores a post with reason; analytics gated", async () => {
    const removed = await moderator.client.post(`${B}/posts/${secondAnswerId}/remove`, {
      reason: "Off-topic for this question",
    });
    expect(removed.status, JSON.stringify(removed.body)).toBe(200);
    expect(removed.body.post.deleted).toBe(true);
    expect(removed.body.post.body).toBe("");
    const restored = await moderator.client.post(`${B}/posts/${secondAnswerId}/restore`, {
      reason: "Restored after review",
    });
    expect(restored.body.post.deleted).toBe(false);
    expect((await plain.client.get(`${B}/admin/analytics`)).status).toBe(403);
    const analytics = await moderator.client.get(`${B}/admin/analytics`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.analytics.definitions).toMatch(/separate indicator/);
  });

  it("report reuses the B10 queue with thread target + dedupe", async () => {
    const report = await plain.client.post(`${B}/threads/${threadId}/report`, {
      reason: "spam",
      description: "Looks like promotional spam.",
    });
    expect(report.status, JSON.stringify(report.body)).toBe(201);
    expect(report.body.reportId).toBeTruthy();
    const row = await prisma().contentReport.findUnique({
      where: { id: report.body.reportId },
    });
    expect(row.targetType).toBe("discussion_thread");
    expect(row.targetThreadId).toBe(threadId);
    const dupe = await plain.client.post(`${B}/threads/${threadId}/report`, {
      reason: "spam",
      description: "Reporting again the same day.",
    });
    expect(dupe.body.duplicate).toBe(true);
    expect(dupe.body.reportId).toBe(report.body.reportId);
    // Self-report refused.
    expect(
      (await author.client.post(`${B}/threads/${threadId}/report`, { reason: "spam" })).status,
    ).toBe(422);
  });

  it("contributions are public and privacy-aware", async () => {
    const res = await new Client().get(
      `${B}/users/${answerer.userId}/contributions`,
    );
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(answerer.userId);
    expect(res.body.answers).toBeGreaterThanOrEqual(1);
    expect(
      (await new Client().get(`${B}/users/no-such-user/contributions`)).status,
    ).toBe(404);
  });
});
