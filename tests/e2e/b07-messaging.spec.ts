import { test, expect, type Page } from "@playwright/test";

// B07 P26 inbox e2e: API fulfilled at network layer (B01–B06 pattern);
// live REST + Socket.IO behaviour is covered by
// tests/integration/b07-messaging.test.ts against real PostgreSQL.
// The socket handshake is stubbed at the network layer (polling 400), so
// the UI exercises its REST + offline-queue paths deterministically.

const me = { id: "me-1", name: "Me Learner", email: "me@example.com", role: "learner", isAnonymous: false };
const participant = (userId: string, name: string, role = "MEMBER") => ({
  userId, name, handle: name.toLowerCase().replace(/\s/g, ""), headline: "Builder",
  avatarUrl: null, role, status: "ACTIVE", joinedAt: "2026-12-20T00:00:00.000Z",
  presence: null, readUpToSequence: 2, deliveredUpToSequence: 2,
});
const conversation = {
  id: "conv-1", type: "DIRECT", title: "Priya Reviewer", subtitle: "Engineering Reviewer",
  description: "", avatarUrl: null, isDemo: false, demoLabel: null,
  createdAt: "2026-12-20T00:00:00.000Z", updatedAt: "2026-12-24T00:00:00.000Z",
  lastMessageAt: "2026-12-24T09:00:00.000Z", preview: "Your tests look solid.",
  lastMessageSenderId: "u-priya", lastSequence: 2, unreadCount: 1, participantCount: 2,
  participants: [participant("me-1", "Me Learner"), participant("u-priya", "Priya Reviewer")],
  me: { role: "MEMBER", status: "ACTIVE", archived: false, muted: false, mutedUntil: null, pinned: false, readUpToSequence: 1, deliveredUpToSequence: 2, visibleFromSequence: 0 },
  context: null, canSend: true, sendBlockedReason: null, blockedByMe: false, version: 1,
};
const group = {
  ...conversation, id: "conv-2", type: "GROUP", title: "Study Group", subtitle: "3 participants",
  preview: "See you at 7", unreadCount: 0, participantCount: 3,
  participants: [participant("me-1", "Me Learner", "OWNER"), participant("u-priya", "Priya Reviewer"), participant("u-rahul", "Rahul Dev")],
  me: { ...conversation.me, role: "OWNER", readUpToSequence: 2 },
};
const message = (id: string, sequence: number, senderId: string, body: string) => ({
  id, conversationId: "conv-1", sequence, clientMessageId: null,
  sender: { userId: senderId, name: senderId === "me-1" ? "Me Learner" : "Priya Reviewer", handle: null, avatarUrl: null },
  senderId, type: "TEXT", body, linkUrl: null, replyTo: null, attachments: [], reactions: [],
  editedAt: null, editCount: 0, deleted: false, deletionScope: null,
  systemEvent: null, systemMeta: null, systemText: null, senderBlockedByMe: false,
  receipts: { deliveredCount: 1, readCount: 1, othersCount: 1 },
  createdAt: "2026-12-24T09:00:00.000Z",
});
const messages = [
  message("m1", 1, "me-1", "Could you review my submission?"),
  message("m2", 2, "u-priya", "Your tests look solid."),
];
const invitation = {
  id: "inv-1", kind: "DIRECT_REQUEST",
  from: { userId: "u-rahul", name: "Rahul Dev", handle: "rahul", headline: "Frontend dev", avatarUrl: null },
  conversationId: null, conversationTitle: null, conversationType: null,
  preview: "Hi, saw your project!", createdAt: "2026-12-24T08:00:00.000Z",
  expiresAt: "2027-01-07T08:00:00.000Z",
};
const preferences = {
  directMessages: "connections", recruiterMessages: "connections", groupInvitations: "connections",
  messageRequests: true, presenceVisibility: "connections", readReceipts: true,
  typingIndicators: true, messageNotifications: true,
};

async function mockApi(page: Page, opts: { signedIn?: boolean } = {}) {
  const sent: unknown[] = [];
  const state = { invitations: [invitation], messages: [...messages] };
  await page.route("**/api/socket.io/**", (route) =>
    route.fulfill({ status: 400, contentType: "text/plain", body: "stubbed" }));
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (!opts.signedIn)
      return json({ success: false, error: "UNAUTHORIZED", message: "Sign in" }, 401);
    if (path === "/api/v1/users/me") return json({ user: me });
    if (path === "/api/v1/messaging/conversations" && method === "GET")
      return json({ items: [conversation, group], nextCursor: null });
    if (path === "/api/v1/messaging/conversations/conv-1" && method === "GET")
      return json({ item: conversation });
    if (path === "/api/v1/messaging/conversations/conv-2" && method === "GET")
      return json({ item: group });
    if (path === "/api/v1/messaging/conversations/conv-1/messages" && method === "GET")
      return json({ items: state.messages, nextCursor: null, hasMoreOlder: false, hasMoreNewer: false, latestSequence: state.messages.length, readUpToSequence: 1, deliveredUpToSequence: 2 });
    if (path === "/api/v1/messaging/conversations/conv-2/messages" && method === "GET")
      return json({ items: [], nextCursor: null, hasMoreOlder: false, hasMoreNewer: false, latestSequence: 0, readUpToSequence: 0, deliveredUpToSequence: 0 });
    if (path === "/api/v1/messaging/conversations/conv-1/messages" && method === "POST") {
      const body = route.request().postDataJSON();
      sent.push(body);
      const item = message(`m${state.messages.length + 1}`, state.messages.length + 1, "me-1", body.body ?? "");
      item.clientMessageId = body.clientMessageId;
      state.messages.push(item);
      return json({ item, deduplicated: false }, 201);
    }
    if (path.endsWith("/read")) return json({ deliveredUpToSequence: 2, readUpToSequence: 2, changed: true });
    if (path === "/api/v1/messaging/invitations") return json({ items: state.invitations });
    if (path === "/api/v1/messaging/invitations/inv-1/accept") {
      state.invitations = [];
      return json({ outcome: "accepted", conversation: { ...conversation, id: "conv-3", title: "Rahul Dev" } });
    }
    if (path === "/api/v1/messaging/unread-count") return json({ unreadCount: 1 });
    if (path === "/api/v1/messaging/preferences") return json({ item: preferences });
    if (path === "/api/v1/messaging/blocks") return json({ items: [] });
    if (path === "/api/v1/messaging/search")
      return json({ items: [{
        messageId: "m2", conversationId: "conv-1", conversationTitle: "Priya Reviewer",
        conversationType: "DIRECT",
        sender: { userId: "u-priya", name: "Priya Reviewer", handle: null, headline: "", avatarUrl: null },
        type: "TEXT", snippet: "Your tests look solid.", fileName: null, sequence: 2,
        createdAt: "2026-12-24T09:00:00.000Z", href: "/inbox?conversation=conv-1&message=m2",
      }], nextCursor: null });
    if (path === "/api/v1/messaging/users/search")
      return json({ items: [{ userId: "u-rahul", name: "Rahul Dev", handle: "rahul", headline: "Frontend dev", avatarUrl: null, allowContact: true }] });
    if (path === "/api/v1/messaging/reports" && method === "POST")
      return json({ item: { id: "rep-1" }, deduplicated: false }, 201);
    if (path === "/api/v1/messaging/blocks" && method === "POST") return json({ ok: true }, 201);
    return json({ items: [] });
  });
  return { sent, state };
}

test("P26 guest sees sign-in state, no sample conversations", async ({ page }) => {
  await mockApi(page);
  await page.goto("/inbox");
  await expect(page.getByText(/Sign in to see your inbox/)).toBeVisible();
  await expect(page.locator("main").getByText(/Priya Reviewer|Sample data/)).toHaveCount(0);
});

test("P26 signed-in list + chat render real API data, send persists via REST", async ({ page }) => {
  const { sent } = await mockApi(page, { signedIn: true });
  await page.goto("/inbox");
  await expect(page.getByRole("heading", { name: "Inbox" })).toBeVisible();
  await expect(page.getByText("Priya Reviewer").first()).toBeVisible();
  await expect(page.getByText("Study Group").first()).toBeVisible();
  await expect(page.getByText("Your tests look solid.").first()).toBeVisible();
  await expect(page.getByText(/Sample data|simulated/i)).toHaveCount(0);
  await page.getByLabel("Write a message").fill("Thanks! Pushing the fix now.");
  await page.getByRole("button", { name: /Send Message/ }).click();
  await expect(page.getByText("Thanks! Pushing the fix now.")).toBeVisible();
  expect(sent).toHaveLength(1);
  expect((sent[0] as { clientMessageId: string }).clientMessageId).toMatch(/^cm-/);
});

test("P26 requests accept, private search, settings preferences", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/inbox?filter=requests");
  await expect(page.getByText("Rahul Dev").first()).toBeVisible();
  await expect(page.getByText("Hi, saw your project!")).toBeVisible();
  await page.getByRole("button", { name: /Accept/ }).first().click();
  await expect(page.getByText(/Request accepted/)).toBeVisible();
  await page.getByLabel("Search all messages").click();
  await page.getByLabel("Search messages").last().fill("tests look");
  await expect(page.getByText(/1 result/)).toBeVisible();
  await page.keyboard.press("Escape").catch(() => undefined);
  await page.getByRole("button", { name: "Close search" }).click();
  await page.getByRole("button", { name: /Inbox Settings/ }).first().click();
  await expect(page.getByText("Message requests")).toBeVisible();
  await expect(page.getByText(/not\s+end-to-end encrypted/)).toBeVisible();
});

test("P26 mobile list-to-chat + dark mode have no horizontal overflow", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/inbox");
  await expect(page.getByText("Priya Reviewer").first()).toBeVisible();
  await page.getByText("Priya Reviewer").first().click();
  await expect(page.getByLabel("Write a message")).toBeVisible();
  await expect(page.getByLabel("Back to conversations")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
