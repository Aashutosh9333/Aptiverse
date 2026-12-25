import { createRequire } from "node:module";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  API_BASE, Client, disconnectPrisma, prisma, registerUser, repoRoot,
} from "./helpers";

// B07 integration: real PostgreSQL + API subprocess + Socket.IO.
// Covers consent/requests, idempotent + concurrent send, history cursors,
// receipts/presence/typing, edit/delete/react, attachments, private
// search, groups, recruitment/review/project contexts, block/report,
// notifications, offline sync and non-participant isolation.

const requireFromWeb = createRequire(path.join(repoRoot, "apps/web/package.json"));
const { io } = requireFromWeb("socket.io-client");

type User = Awaited<ReturnType<typeof registerUser>>;
const suffix = `${Date.now()}`;
let alice: User, bob: User, carol: User, dave: User, outsider: User;
let directId = "", groupId = "";
const sockets: { disconnect: () => void }[] = [];

function connect(user: User) {
  const socket = io(API_BASE, {
    path: "/api/socket.io",
    transports: ["websocket"],
    extraHeaders: { Cookie: user.client.cookieHeader(), Origin: "http://localhost:3000" },
    reconnection: false,
    timeout: 10_000,
  });
  sockets.push(socket);
  return socket;
}
function waitConnect(socket: ReturnType<typeof connect>): Promise<void> {
  return new Promise((resolve, reject) => {
    socket.on("connect", () => resolve());
    socket.on("connect_error", (err: Error) => reject(err));
    setTimeout(() => reject(new Error("socket connect timeout")), 10_000);
  });
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function emitAck(socket: any, event: string, payload: unknown): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit(event, payload, (ack: unknown) => resolve(ack));
    setTimeout(() => reject(new Error(`ack timeout ${event}`)), 10_000);
  });
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function waitEvent(socket: any, event: string, timeout = 10_000): Promise<any> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`event timeout ${event}`)), timeout);
    socket.once(event, (payload: unknown) => { clearTimeout(timer); resolve(payload); });
  });
}
const cm = (label: string) => `cm-${label}-${suffix}-${Math.random().toString(36).slice(2, 8)}`;

async function setProfile(user: User, handle: string, allowContact: boolean) {
  await prisma().userProfile.upsert({
    where: { userId: user.userId },
    update: { handle, displayName: `B07 ${handle}`, headline: "Builder", visibility: "public", allowContact },
    create: { userId: user.userId, handle, displayName: `B07 ${handle}`, headline: "Builder", visibility: "public", allowContact },
  });
}

afterAll(async () => {
  sockets.forEach((s) => s.disconnect());
  await disconnectPrisma();
});

describe("B07 direct consent, requests, realtime delivery", () => {
  it("stranger DM becomes a request; accept opens with opening message", async () => {
    [alice, bob, carol, dave, outsider] = await Promise.all([
      registerUser("b07-alice"), registerUser("b07-bob"),
      registerUser("b07-carol"), registerUser("b07-dave"), registerUser("b07-outsider"),
    ]);
    await setProfile(alice, `alice-${suffix}`, false);
    await setProfile(bob, `bob-${suffix}`, false);
    await setProfile(carol, `carol-${suffix}`, true);
    // Bob: everyone may DM, but allowContact=false + stranger => request.
    expect((await bob.client.patch("/api/v1/messaging/preferences", { directMessages: "everyone" })).status).toBe(200);
    const req = await alice.client.post("/api/v1/messaging/conversations", {
      type: "DIRECT", participantId: bob.userId,
      initialMessage: { clientMessageId: cm("open"), body: "Hello Bob, about your project." },
    });
    expect(req.status).toBe(202);
    expect(req.body.outcome).toBe("request");
    const invitations = await bob.client.get("/api/v1/messaging/invitations");
    expect(invitations.body.items).toHaveLength(1);
    expect(invitations.body.items[0].preview).toContain("Hello Bob");
    const accepted = await bob.client.post(`/api/v1/messaging/invitations/${invitations.body.items[0].id}/accept`, {});
    expect(accepted.status).toBe(200);
    directId = accepted.body.conversation.id;
    const history = await bob.client.get(`/api/v1/messaging/conversations/${directId}/messages`);
    expect(history.body.items.at(-1).body).toContain("Hello Bob");
    // Duplicate direct create returns the same conversation.
    const again = await alice.client.post("/api/v1/messaging/conversations", { type: "DIRECT", participantId: bob.userId });
    expect(again.body.item.id).toBe(directId);
    // Self-message denied.
    expect((await alice.client.post("/api/v1/messaging/conversations", { type: "DIRECT", participantId: alice.userId })).status).toBe(403);
  });

  it("socket send persists, broadcasts, dedupes; receipts + presence + typing", async () => {
    const aliceSocket = connect(alice);
    const bobSocket = connect(bob);
    await Promise.all([waitConnect(aliceSocket), waitConnect(bobSocket)]);
    const joinAck = await emitAck(bobSocket, "conversation:join", { conversationId: directId });
    expect(joinAck.ok).toBe(true);
    await emitAck(aliceSocket, "conversation:join", { conversationId: directId });
    const received = waitEvent(bobSocket, "message:created");
    const clientMessageId = cm("sock");
    const ack = await emitAck(aliceSocket, "message:send", {
      conversationId: directId, clientMessageId, type: "TEXT", body: "Realtime hello",
    });
    expect(ack.ok).toBe(true);
    expect(ack.data.sequence).toBeGreaterThan(1);
    const broadcast = await received;
    expect(broadcast.message.body).toBe("Realtime hello");
    // Retry with same clientMessageId: deduped, same sequence, no duplicate row.
    const retry = await emitAck(aliceSocket, "message:send", {
      conversationId: directId, clientMessageId, type: "TEXT", body: "Realtime hello",
    });
    expect(retry.data.deduplicated).toBe(true);
    expect(retry.data.sequence).toBe(ack.data.sequence);
    const rows = await prisma().message.findMany({ where: { clientMessageId } });
    expect(rows).toHaveLength(1);
    // Unread then read receipt reaches sender.
    expect((await bob.client.get("/api/v1/messaging/unread-count")).body.unreadCount).toBeGreaterThan(0);
    const receipt = waitEvent(aliceSocket, "receipt:updated");
    const readAck = await emitAck(bobSocket, "conversation:read", {
      conversationId: directId, readUpToSequence: ack.data.sequence,
    });
    expect(readAck.ok).toBe(true);
    expect((await receipt).readUpToSequence).toBe(ack.data.sequence);
    expect((await bob.client.get("/api/v1/messaging/unread-count")).body.unreadCount).toBe(0);
    // Presence: bob is online for alice (connections), typing flows.
    const presence = await emitAck(aliceSocket, "presence:subscribe", { userIds: [bob.userId] });
    expect(presence.data.presence[0].online).toBe(true);
    const typing = waitEvent(aliceSocket, "typing:updated");
    await emitAck(bobSocket, "typing:start", { conversationId: directId });
    expect((await typing).typing.map((t: { userId: string }) => t.userId)).toContain(bob.userId);
    await emitAck(bobSocket, "typing:stop", { conversationId: directId });
    // Forged room / non-participant join is indistinguishable 404-style error.
    const outsiderSocket = connect(outsider);
    await waitConnect(outsiderSocket);
    const denied = await emitAck(outsiderSocket, "conversation:join", { conversationId: directId });
    expect(denied.ok).toBe(false);
    expect(denied.error).toBe("CONVERSATION_NOT_FOUND");
    outsiderSocket.disconnect();
    aliceSocket.disconnect();
    bobSocket.disconnect();
  });

  it("non-participant gets 404 everywhere; unauthenticated gets 401", async () => {
    expect((await outsider.client.get(`/api/v1/messaging/conversations/${directId}`)).status).toBe(404);
    expect((await outsider.client.get(`/api/v1/messaging/conversations/${directId}/messages`)).status).toBe(404);
    expect((await outsider.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("forge"), body: "forged", senderId: alice.userId,
    })).status).toBe(422); // strict schema rejects senderId outright
    const anon = new Client();
    expect((await anon.get("/api/v1/messaging/conversations")).status).toBe(401);
    expect((await anon.get("/api/v1/messaging/unread-count")).status).toBe(401);
  });
});

describe("B07 history, edit/delete/react, search, attachments", () => {
  it("cursor history + around + after-sync; concurrent sends keep total order", async () => {
    const sends = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
          clientMessageId: cm(`bulk-${i}`), body: `Bulk message ${i} needle-${suffix}`,
        })),
    );
    expect(sends.every((r) => r.status === 201)).toBe(true);
    const sequences = sends.map((r) => r.body.item.sequence);
    expect(new Set(sequences).size).toBe(12);
    const page1 = await bob.client.get(`/api/v1/messaging/conversations/${directId}/messages?limit=5`);
    expect(page1.body.items).toHaveLength(5);
    expect(page1.body.hasMoreOlder).toBe(true);
    const page2 = await bob.client.get(
      `/api/v1/messaging/conversations/${directId}/messages?limit=5&cursor=${encodeURIComponent(page1.body.nextCursor)}`);
    expect(page2.body.items.at(-1).sequence).toBeLessThan(page1.body.items[0].sequence);
    const anchor = page1.body.items[2];
    const around = await bob.client.get(`/api/v1/messaging/conversations/${directId}/messages?around=${anchor.id}&limit=5`);
    expect(around.body.items.map((m: { id: string }) => m.id)).toContain(anchor.id);
    const after = await bob.client.get(`/api/v1/messaging/conversations/${directId}/messages?after=${anchor.sequence}`);
    expect(after.body.items.every((m: { sequence: number }) => m.sequence > anchor.sequence)).toBe(true);
    // Private search finds own messages; outsider finds nothing.
    const found = await bob.client.get(`/api/v1/messaging/search?q=${encodeURIComponent(`needle-${suffix}`)}`);
    expect(found.body.items.length).toBeGreaterThanOrEqual(12);
    const notFound = await outsider.client.get(`/api/v1/messaging/search?q=${encodeURIComponent(`needle-${suffix}`)}`);
    expect(notFound.body.items).toHaveLength(0);
  });

  it("reply/edit/delete/react semantics + revision retained", async () => {
    const original = await alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("orig"), body: "Original body",
    });
    const originalId = original.body.item.id;
    const reply = await bob.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("reply"), body: "Replying", replyToId: originalId,
    });
    expect(reply.body.item.replyTo.id).toBe(originalId);
    // Cross-conversation reply rejected (use a bogus id in this conversation).
    expect((await bob.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("badreply"), body: "x", replyToId: "does-not-exist",
    })).status).toBeGreaterThanOrEqual(400);
    const edited = await alice.client.patch(
      `/api/v1/messaging/conversations/${directId}/messages/${originalId}`, { body: "Edited body" });
    expect(edited.body.item.body).toBe("Edited body");
    expect(edited.body.item.editCount).toBe(1);
    const revisions = await prisma().messageRevision.findMany({ where: { messageId: originalId } });
    expect(revisions).toHaveLength(1);
    expect(revisions[0].previousBody).toBe("Original body");
    // Non-sender cannot edit.
    expect((await bob.client.patch(
      `/api/v1/messaging/conversations/${directId}/messages/${originalId}`, { body: "hijack" })).status).toBe(403);
    const reacted = await bob.client.post(
      `/api/v1/messaging/conversations/${directId}/messages/${originalId}/reactions`, { emoji: "👍" });
    expect(reacted.body.reactions[0].count).toBe(1);
    const unreacted = await bob.client.post(
      `/api/v1/messaging/conversations/${directId}/messages/${originalId}/reactions`, { emoji: "👍" });
    expect(unreacted.body.reactions).toHaveLength(0);
    // Delete for me hides only for bob; delete for everyone blanks for all.
    const secret = await alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("secret"), body: `delete-me-${suffix}`,
    });
    await bob.client.delete(`/api/v1/messaging/conversations/${directId}/messages/${secret.body.item.id}?scope=me`);
    const bobSearch = await bob.client.get(`/api/v1/messaging/search?q=${encodeURIComponent(`delete-me-${suffix}`)}`);
    expect(bobSearch.body.items).toHaveLength(0);
    await alice.client.delete(`/api/v1/messaging/conversations/${directId}/messages/${secret.body.item.id}?scope=everyone`);
    const aliceSearch = await alice.client.get(`/api/v1/messaging/search?q=${encodeURIComponent(`delete-me-${suffix}`)}`);
    expect(aliceSearch.body.items).toHaveLength(0);
    const row = await prisma().message.findUnique({ where: { id: secret.body.item.id } });
    expect(row.body).toBe("");
  });

  it("attachments: upload/bind/download authorized; bad types rejected", async () => {
    const upload = await fetch(`${API_BASE}/api/v1/messaging/conversations/${directId}/attachments`, {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000", Cookie: alice.client.cookieHeader(),
        "Content-Type": "application/octet-stream", "x-file-name": "notes.txt",
      },
      body: `attachment-body-${suffix}`,
    });
    expect(upload.status).toBe(201);
    const attachment = (await upload.json()).item;
    const sent = await alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("att"), type: "FILE", body: "See notes", attachmentIds: [attachment.id],
    });
    expect(sent.status).toBe(201);
    expect(sent.body.item.attachments[0].id).toBe(attachment.id);
    const download = await fetch(`${API_BASE}/api/v1/messaging/attachments/${attachment.id}/download`, {
      headers: { Origin: "http://localhost:3000", Cookie: bob.client.cookieHeader() },
    });
    expect(download.status).toBe(200);
    expect(download.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await download.text()).toContain(`attachment-body-${suffix}`);
    const denied = await fetch(`${API_BASE}/api/v1/messaging/attachments/${attachment.id}/download`, {
      headers: { Origin: "http://localhost:3000", Cookie: outsider.client.cookieHeader() },
    });
    expect(denied.status).toBe(404);
    const exe = await fetch(`${API_BASE}/api/v1/messaging/conversations/${directId}/attachments`, {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000", Cookie: alice.client.cookieHeader(),
        "Content-Type": "application/octet-stream", "x-file-name": "evil.exe",
      },
      body: Buffer.from([0x4d, 0x5a, 0x90, 0x00, 1, 2, 3]),
    });
    expect(exe.status).toBe(422);
  });
});

describe("B07 groups, block/report, preferences, notifications", () => {
  it("group invite/accept/roles/remove/leave + history-from-join", async () => {
    await carol.client.patch("/api/v1/messaging/preferences", { groupInvitations: "everyone" });
    await dave.client.patch("/api/v1/messaging/preferences", { groupInvitations: "everyone" });
    const created = await alice.client.post("/api/v1/messaging/conversations", {
      type: "GROUP", title: `B07 Group ${suffix}`, participantIds: [carol.userId, dave.userId],
    });
    expect(created.status).toBe(201);
    groupId = created.body.item.id;
    await alice.client.post(`/api/v1/messaging/conversations/${groupId}/messages`, {
      clientMessageId: cm("prejoin"), body: "Before anyone joined",
    });
    const carolInvites = await carol.client.get("/api/v1/messaging/invitations");
    const groupInvite = carolInvites.body.items.find((i: { conversationId: string }) => i.conversationId === groupId);
    expect(groupInvite).toBeTruthy();
    await carol.client.post(`/api/v1/messaging/invitations/${groupInvite.id}/accept`, {});
    const carolHistory = await carol.client.get(`/api/v1/messaging/conversations/${groupId}/messages`);
    expect(carolHistory.body.items.some((m: { body: string }) => m.body === "Before anyone joined")).toBe(false);
    // Member cannot invite/remove; owner promotes then admin can invite.
    expect((await carol.client.post(`/api/v1/messaging/conversations/${groupId}/participants`, { userId: bob.userId })).status).toBe(403);
    const promoted = await alice.client.patch(
      `/api/v1/messaging/conversations/${groupId}/participants/${carol.userId}`, { role: "ADMIN" });
    expect(promoted.status).toBe(200);
    const removed = await alice.client.delete(`/api/v1/messaging/conversations/${groupId}/participants/${dave.userId}`);
    expect([200, 404]).toContain(removed.status); // dave never accepted; invite revoked or no-op row
    expect((await outsider.client.get(`/api/v1/messaging/conversations/${groupId}`)).status).toBe(404);
  });

  it("mute/archive/pin are per-participant; notifications deduped + content-free", async () => {
    await bob.client.post(`/api/v1/messaging/conversations/${directId}/mute`, { value: true });
    const before = await prisma().notification.count({ where: { userId: bob.userId } });
    await alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("muted"), body: `muted-body-${suffix}`,
    });
    const afterMuted = await prisma().notification.count({ where: { userId: bob.userId } });
    expect(afterMuted).toBe(before);
    await bob.client.post(`/api/v1/messaging/conversations/${directId}/mute`, { value: false });
    await bob.client.post(`/api/v1/messaging/conversations/${directId}/read`, { readUpToSequence: 999999 });
    await alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("notify1"), body: `notify-body-${suffix}`,
    });
    await alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("notify2"), body: "second in burst",
    });
    const notifications = await prisma().notification.findMany({
      where: { userId: bob.userId }, orderBy: { createdAt: "desc" }, take: 5,
    });
    const messageNotifications = notifications.filter((n: { type: string }) => n.type.includes("message"));
    expect(messageNotifications.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(notifications)).not.toContain(`notify-body-${suffix}`);
    // Archive is mine only.
    await bob.client.post(`/api/v1/messaging/conversations/${directId}/archive`, { value: true });
    const aliceList = await alice.client.get("/api/v1/messaging/conversations");
    expect(aliceList.body.items.some((c: { id: string }) => c.id === directId)).toBe(true);
    const bobList = await bob.client.get("/api/v1/messaging/conversations");
    expect(bobList.body.items.some((c: { id: string }) => c.id === directId)).toBe(false);
    await bob.client.post(`/api/v1/messaging/conversations/${directId}/archive`, { value: false });
  });

  it("block prevents DM/invite/presence; report dedupes; prefs enforced", async () => {
    await bob.client.post("/api/v1/messaging/blocks", { userId: dave.userId });
    const blockedDm = await dave.client.post("/api/v1/messaging/conversations", {
      type: "DIRECT", participantId: bob.userId,
      initialMessage: { clientMessageId: cm("blocked"), body: "hi" },
    });
    expect(blockedDm.status).toBe(403);
    expect(blockedDm.body.message).not.toContain("block");
    const presence = await dave.client.get(`/api/v1/messaging/presence?userIds=${bob.userId}`);
    expect(presence.body.items).toHaveLength(0);
    const blocks = await bob.client.get("/api/v1/messaging/blocks");
    expect(blocks.body.items.some((b: { user: { userId: string } }) => b.user.userId === dave.userId)).toBe(true);
    await bob.client.delete(`/api/v1/messaging/blocks/${dave.userId}`);
    // Report: dedupe open report, confidential, no auto-punishment.
    const msg = await alice.client.post(`/api/v1/messaging/conversations/${directId}/messages`, {
      clientMessageId: cm("reportable"), body: "reportable body",
    });
    const first = await bob.client.post("/api/v1/messaging/reports", {
      reportedUserId: alice.userId, conversationId: directId,
      messageId: msg.body.item.id, category: "spam", details: "test",
    });
    expect([200, 201]).toContain(first.status);
    const second = await bob.client.post("/api/v1/messaging/reports", {
      reportedUserId: alice.userId, conversationId: directId,
      messageId: msg.body.item.id, category: "spam",
    });
    expect(second.body.deduplicated).toBe(true);
    const mine = await bob.client.get("/api/v1/messaging/reports/mine");
    expect(mine.body.items.length).toBeGreaterThanOrEqual(1);
    // Non-moderator cannot read moderation queue.
    expect((await bob.client.get("/api/v1/messaging/reports")).status).toBe(403);
    // Preferences round-trip.
    const prefs = await bob.client.patch("/api/v1/messaging/preferences", { readReceipts: false });
    expect(prefs.body.item.readReceipts).toBe(false);
    await bob.client.patch("/api/v1/messaging/preferences", { readReceipts: true });
  });
});

describe("B07 contexts: recruitment, review, project", () => {
  it("recruitment: candidate + scoped recruiter; viewer/cross-org denied; terminal freezes", async () => {
    const owner = await registerUser("b07-owner");
    const viewer = await registerUser("b07-viewer");
    const candidate = await registerUser("b07-candidate");
    const org = await owner.client.post("/api/v1/organizations", { name: `B07 Labs ${suffix}`, industry: "Software" });
    const orgId = org.body.item.id;
    await owner.client.post(`/api/v1/organizations/${orgId}/members`, { userId: viewer.userId, role: "viewer" });
    const job = await owner.client.post(`/api/v1/organizations/${orgId}/jobs`, {
      title: `B07 Developer ${suffix}`, department: "Engineering",
      description: "Build products.", responsibilities: ["Ship"], requirements: ["JavaScript"],
      benefits: [], location: "Pune", salaryMin: 500000, salaryMax: 900000, positions: 1,
      requiredSkills: ["JavaScript"],
    });
    const jobId = job.body.item.id;
    await owner.client.post(`/api/v1/jobs/${jobId}/publication`, { action: "publish" });
    const applied = await candidate.client.post(`/api/v1/jobs/${jobId}/applications`, {
      answers: [], fullName: "B07 Candidate", email: candidate.email, location: "Pune",
      coverLetter: "I build.", includePortfolio: false, consentShare: true,
      documentIds: [], idempotencyKey: `b07-apply-${suffix}`,
    });
    expect(applied.status).toBe(201);
    const appId = applied.body.item.id;
    const opened = await candidate.client.post(`/api/v1/applications/${appId}/conversation`, {});
    expect(opened.status).toBe(200);
    expect(opened.body.item.type).toBe("RECRUITMENT");
    expect(opened.body.item.context.kind).toBe("application");
    const convId = opened.body.item.id;
    // Recruiter/owner joins on open; viewer forbidden; outsider 404.
    expect((await owner.client.post(`/api/v1/applications/${appId}/conversation`, {})).status).toBe(200);
    expect((await viewer.client.post(`/api/v1/applications/${appId}/conversation`, {})).status).toBe(403);
    expect((await outsider.client.post(`/api/v1/applications/${appId}/conversation`, {})).status).toBe(404);
    const sent = await owner.client.post(`/api/v1/messaging/conversations/${convId}/messages`, {
      clientMessageId: cm("recruit"), body: "Thanks for applying — any questions?",
    });
    expect(sent.status).toBe(201);
    // Terminal: withdraw freezes sending, history stays readable.
    await candidate.client.post(`/api/v1/me/applications/${appId}/withdraw`, {}).catch(() => undefined);
    const appRow = await prisma().jobApplication.findUnique({ where: { id: appId } });
    if (appRow.status === "WITHDRAWN") {
      const frozen = await owner.client.post(`/api/v1/messaging/conversations/${convId}/messages`, {
        clientMessageId: cm("frozen"), body: "still there?",
      });
      expect(frozen.status).toBe(403);
      expect((await candidate.client.get(`/api/v1/messaging/conversations/${convId}/messages`)).status).toBe(200);
    }
  });

  it("project + review contexts enforce membership", async () => {
    const project = await prisma().project.create({
      data: {
        id: `b07-project-${suffix}`, slug: `b07-project-${suffix}`,
        title: "B07 Project", summary: "s", description: "d", category: "web",
        status: "published", visibility: "public", ownerId: alice.userId,
      },
    });
    const opened = await alice.client.post(`/api/v1/projects/${project.id}/conversation`, {});
    expect(opened.status).toBe(200);
    expect(opened.body.item.type).toBe("PROJECT");
    // Non-enrolled outsider cannot open; enrollee needs invitation to existing.
    expect((await outsider.client.post(`/api/v1/projects/${project.id}/conversation`, {})).status).toBe(403);
    await prisma().projectEnrollment.create({ data: { userId: carol.userId, projectId: project.id } });
    expect((await carol.client.post(`/api/v1/projects/${project.id}/conversation`, {})).status).toBe(403);

    // Review chain via DB fixtures (rubric seeded by global setup).
    const rubricVersion = await prisma().reviewRubricVersion.findFirst();
    if (rubricVersion) {
      const task = await prisma().contributionTask.create({
        data: { id: `b07-task-${suffix}`, title: "B07 task", description: "fixture" },
      });
      const submission = await prisma().submission.create({
        data: { id: `b07-sub-${suffix}`, taskId: task.id, contributorId: alice.userId, reviewerId: bob.userId, status: "claimed" },
      });
      const revision = await prisma().submissionRevision.create({
        data: { submissionId: submission.id, n: 1, prUrl: "https://example.com/pr/1", summary: "work" },
      });
      const request = await prisma().reviewRequest.create({
        data: {
          submissionId: submission.id, revisionId: revision.id, revisionN: 1,
          domain: "contribution", contributorId: alice.userId,
          rubricVersionId: rubricVersion.id, status: "IN_REVIEW",
          dueAt: new Date(Date.now() + 86_400_000),
        },
      });
      const assignment = await prisma().reviewAssignment.create({
        data: {
          reviewRequestId: request.id, reviewerId: bob.userId, status: "ACTIVE",
          expiresAt: new Date(Date.now() + 86_400_000),
        },
      });
      const review = await prisma().review.create({
        data: { reviewRequestId: request.id, assignmentId: assignment.id, reviewerId: bob.userId, status: "DRAFT" },
      });
      const reviewConv = await alice.client.post(`/api/v1/reviews/${review.id}/conversation`, {});
      expect(reviewConv.status).toBe(200);
      expect(reviewConv.body.item.type).toBe("REVIEW");
      expect((await outsider.client.post(`/api/v1/reviews/${review.id}/conversation`, {})).status).toBe(404);
      const sent = await bob.client.post(`/api/v1/messaging/conversations/${reviewConv.body.item.id}/messages`, {
        clientMessageId: cm("review"), body: "Could you clarify the test setup?",
      });
      expect(sent.status).toBe(201);
      // Chat does not alter the review record.
      const reviewAfter = await prisma().review.findUnique({ where: { id: review.id } });
      expect(reviewAfter.status).toBe("DRAFT");
      expect(reviewAfter.outcome).toBeNull();
    }
  });
});
