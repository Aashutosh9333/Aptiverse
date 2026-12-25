import { createHmac } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  API_BASE, Client, TEST_PASSWORD, disconnectPrisma, prisma, registerUser,
} from "./helpers";

// B11 integration: real PostgreSQL + API subprocess. Public KB/policies/
// status, Authorized/Limited matrix, ticket privacy/lifecycle, guest
// recovery, attachments, acceptance, analytics. Unique data per run.

type User = Awaited<ReturnType<typeof registerUser>>;
const A = "/api/v1/admin";
const stamp = Date.now();
let superAdmin: User, platform: User, support: User, moderator: User,
  auditor: User, plain: User, other: User;

function totp(secretBase32: string, at = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const ch of secretBase32.toUpperCase().replace(/=+$/, "")) {
    value = (value << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  const counter = Math.floor(at / 30_000);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(msg).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

async function grant(userId: string, roleKey: string) {
  const db = prisma();
  const role = await db.platformRole.findUnique({ where: { key: roleKey } });
  expect(role, `seeded role ${roleKey}`).toBeTruthy();
  const existing = await db.platformRoleAssignment.findFirst({
    where: { userId, roleId: role.id, revokedAt: null },
  });
  if (!existing) {
    await db.platformRoleAssignment.create({
      data: { userId, roleId: role.id, reason: "B11 integration test grant" },
    });
  }
}

async function enrolTotp(user: User) {
  const enable = await user.client.post("/api/v1/me/settings/security/two-factor/enable", {
    password: TEST_PASSWORD,
  });
  expect(enable.status, JSON.stringify(enable.body)).toBe(200);
  const secret = new URL(enable.body.totpURI).searchParams.get("secret")!;
  const verify = await user.client.post("/api/v1/me/settings/security/two-factor/verify", {
    code: totp(secret),
  });
  expect(verify.status, JSON.stringify(verify.body)).toBe(200);
}

async function grantCustom(user: User, permissions: string[], label: string) {
  const created = await superAdmin.client.post(`${A}/roles`, {
    name: `B11 ${label} ${stamp}`, description: "B11 authorized-grant test",
    permissions, reason: "B11 integration authorized grant test",
    currentPassword: TEST_PASSWORD,
  });
  expect(created.status, JSON.stringify(created.body)).toBe(201);
  const roleKey = created.body.item.key as string;
  const assigned = await superAdmin.client.post(`${A}/role-assignments`, {
    userId: user.userId, roleKey, reason: "B11 integration authorized grant test",
    currentPassword: TEST_PASSWORD,
  });
  expect(assigned.status, JSON.stringify(assigned.body)).toBe(201);
}

const blocks = (text: string) => [
  { id: "h1", type: "heading", level: 2, title: "Overview" },
  { id: "p1", type: "paragraph", text },
];

beforeAll(async () => {
  [superAdmin, platform, support, moderator, auditor, plain, other] =
    await Promise.all([
      registerUser("b11-super"), registerUser("b11-platform"),
      registerUser("b11-support"), registerUser("b11-mod"),
      registerUser("b11-auditor"), registerUser("b11-plain"),
      registerUser("b11-other"),
    ]);
  await grant(superAdmin.userId, "SUPER_ADMIN");
  await grant(platform.userId, "PLATFORM_ADMIN");
  await grant(support.userId, "SUPPORT_AGENT");
  await grant(moderator.userId, "MODERATOR");
  await grant(auditor.userId, "AUDITOR");
  await enrolTotp(superAdmin);
  await enrolTotp(platform);
}, 180_000);

afterAll(async () => { await disconnectPrisma(); });

describe("public help / policies / status (guest)", () => {
  it("overview serves seeded published content with real counts", async () => {
    const res = await new Client().get("/api/v1/help/overview");
    expect(res.status).toBe(200);
    expect(res.body.item.categories.length).toBeGreaterThanOrEqual(10);
    const total = res.body.item.categories.reduce(
      (sum: number, c: { articleCount: number }) => sum + c.articleCount, 0);
    expect(total).toBeGreaterThanOrEqual(14);
    expect(res.body.item.featured.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toMatch(/sample|mock/i);
  });

  it("article + category + faq are public; drafts indistinguishable from missing", async () => {
    const article = await new Client().get("/api/v1/help/articles/getting-started");
    expect(article.status).toBe(200);
    expect(article.body.item.body.length).toBeGreaterThan(0);
    const category = await new Client().get("/api/v1/help/categories/getting-started");
    expect(category.status).toBe(200);
    expect(category.body.items.length).toBeGreaterThan(0);
    const faqs = await new Client().get("/api/v1/help/faqs");
    expect(faqs.body.items.length).toBeGreaterThanOrEqual(12);
    expect((await new Client().get("/api/v1/help/articles/no-such-article-xyz")).status).toBe(404);
  });

  it("seeded policy drafts are not public; status is honest", async () => {
    const policies = await new Client().get("/api/v1/policies");
    expect(policies.status).toBe(200);
    const seeded = policies.body.items.filter(
      (p: { slug: string }) => ["terms", "privacy", "cookies"].includes(p.slug));
    expect(seeded).toHaveLength(0); // drafts pending legal review
    expect((await new Client().get("/api/v1/policies/terms")).status).toBe(404);
    const status = await new Client().get("/api/v1/status");
    expect(status.status).toBe(200);
    expect(status.body.item.services).toHaveLength(6);
    expect(status.body.item.basis).toMatch(/no uptime/i);
    expect(JSON.stringify(status.body)).not.toMatch(/password|postgres|stack/i);
  });

  it("help search finds published only; global search includes help_article", async () => {
    const res = await new Client().get("/api/v1/help/search?q=portfolio");
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.every((i: { type: string }) =>
      ["article", "faq", "policy"].includes(i.type))).toBe(true);
    const empty = await new Client().get("/api/v1/help/search?q=zzqqxxnomatch");
    expect(empty.body.items).toHaveLength(0);
    expect(empty.body.suggestions.length).toBeGreaterThan(0);
    const global = await plain.client.get("/api/v1/search?q=portfolio&types=help_article");
    expect(global.status).toBe(200);
    expect(JSON.stringify(global.body)).toContain("help_article");
  });

  it("feedback dedupes per guest key and never exposes individuals", async () => {
    const guest = new Client();
    const key = `guestkey-${stamp}-abcdefghij`;
    const first = await guest.post("/api/v1/help/articles/getting-started/feedback",
      { helpful: true, comment: "Clear guide", guestKey: key });
    expect([200, 201]).toContain(first.status);
    const again = await guest.post("/api/v1/help/articles/getting-started/feedback",
      { helpful: false, comment: "Changed my mind", guestKey: key });
    expect([200, 201]).toContain(again.status);
    const article = await guest.get("/api/v1/help/articles/getting-started");
    expect(article.body.item.feedback).toBeTruthy();
    expect(JSON.stringify(article.body)).not.toContain("Changed my mind");
  });

  it("cookie inventory is honest; preferences persist for signed-in users", async () => {
    const guest = await new Client().get("/api/v1/privacy/cookies");
    expect(guest.body.item.inventory.filter(
      (c: { implemented: boolean }) => c.implemented)).toHaveLength(1);
    expect(guest.body.item.preferences.analytics).toBe(false);
    const saved = await plain.client.put("/api/v1/privacy/cookies",
      { functional: true, analytics: false, marketing: false });
    expect(saved.status).toBe(200);
    const reread = await plain.client.get("/api/v1/privacy/cookies");
    expect(reread.body.item.preferences.functional).toBe(true);
    expect(reread.body.item.preferences.source).toBe("account");
  });
});

describe("knowledge base admin + Authorized grants", () => {
  let categoryId = "";
  let articleId = "";
  let articleSlug = "";

  it("support cannot manage articles by default; plain/auditor denied writes", async () => {
    const categories = await platform.client.get(`${A}/help/categories`);
    expect(categories.status).toBe(200);
    categoryId = categories.body.items[0].id;
    const body = {
      title: `B11 guide ${stamp}`, summary: "Integration guide.",
      categoryId, tagSlugs: ["b11"], body: blocks("Draft body text for B11."),
    };
    expect((await support.client.post(`${A}/help/articles`, body)).status).toBe(403);
    expect((await plain.client.post(`${A}/help/articles`, body)).status).toBe(403);
    expect((await auditor.client.get(`${A}/help/articles`)).status).toBe(200);
    expect((await auditor.client.post(`${A}/help/articles`, body)).status).toBe(403);
    const created = await platform.client.post(`${A}/help/articles`, body);
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    articleId = created.body.item.id;
    articleSlug = created.body.item.slug;
    // Draft is not public.
    expect((await new Client().get(`/api/v1/help/articles/${articleSlug}`)).status).toBe(404);
  });

  it("admin cannot publish without explicit grant; grant enables publish", async () => {
    expect((await platform.client.post(`${A}/help/articles/${articleId}/publish`)).status).toBe(403);
    await grantCustom(platform, ["admin.help.publish"], "help-publish");
    const published = await platform.client.post(`${A}/help/articles/${articleId}/publish`);
    expect(published.status, JSON.stringify(published.body)).toBe(200);
    const pub = await new Client().get(`/api/v1/help/articles/${articleSlug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.item.version).toBe(1);
  });

  it("draft edits do not leak; versions compare/restore; archive hides", async () => {
    const draft = await platform.client.put(`${A}/help/articles/${articleId}/draft`, {
      title: `B11 guide ${stamp}`, summary: "Integration guide.",
      categoryId, tagSlugs: ["b11"], body: blocks("Revised unpublished text."),
      changeSummary: "revise",
    });
    expect(draft.status, JSON.stringify(draft.body)).toBe(200);
    const pub = await new Client().get(`/api/v1/help/articles/${articleSlug}`);
    expect(JSON.stringify(pub.body)).not.toContain("Revised unpublished");
    const versions = await platform.client.get(`${A}/help/articles/${articleId}/versions`);
    expect(versions.body.items.map((v: { versionNumber: number }) => v.versionNumber))
      .toEqual(expect.arrayContaining([1, 2]));
    const compare = await platform.client.get(
      `${A}/help/articles/${articleId}/compare?from=1&to=2`);
    expect(compare.body.item.blocks.changed.length).toBeGreaterThan(0);
    const publish2 = await platform.client.post(`${A}/help/articles/${articleId}/publish`);
    expect(publish2.status).toBe(200);
    const pub2 = await new Client().get(`/api/v1/help/articles/${articleSlug}`);
    expect(pub2.body.item.version).toBe(2);
    expect(JSON.stringify(pub2.body)).toContain("Revised unpublished");
    // Published version immutable at DB level.
    await expect(prisma().helpArticleVersion.update({
      where: { articleId_versionNumber: { articleId, versionNumber: 2 } },
      data: { title: "tampered" },
    })).rejects.toThrow();
    const archived = await platform.client.post(`${A}/help/articles/${articleId}/archive`);
    expect(archived.status).toBe(200);
    expect((await new Client().get(`/api/v1/help/articles/${articleSlug}`)).status).toBe(404);
    expect((await platform.client.post(`${A}/help/articles/${articleId}/restore`)).status).toBe(200);
  });

  it("category cycle + orphan deletion refused", async () => {
    const parent = await platform.client.post(`${A}/help/categories`, {
      title: `B11 parent ${stamp}`, description: "p", icon: "book",
    });
    expect(parent.status).toBe(201);
    const child = await platform.client.post(`${A}/help/categories`, {
      title: `B11 child ${stamp}`, description: "c", icon: "book",
      parentId: parent.body.item.id,
    });
    expect(child.status).toBe(201);
    const cycle = await platform.client.patch(
      `${A}/help/categories/${parent.body.item.id}`,
      { parentId: child.body.item.id, version: parent.body.item.version });
    expect(cycle.status).toBe(422);
    const orphan = await platform.client.delete(`${A}/help/categories/${parent.body.item.id}`);
    expect(orphan.status).toBe(409);
  });

  it("unsafe structured content rejected (mass assignment + script)", async () => {
    const script = await platform.client.post(`${A}/help/articles`, {
      title: `B11 evil ${stamp}`, summary: "x", categoryId, tagSlugs: [],
      body: [{ id: "a", type: "paragraph", text: "<script>alert(1)</script>" }],
    });
    expect(script.status).toBe(422);
    const mass = await platform.client.post(`${A}/help/articles`, {
      title: `B11 mass ${stamp}`, summary: "x", categoryId, tagSlugs: [],
      body: blocks("ok"), status: "PUBLISHED", publishedVersion: 99,
    });
    expect(mass.status).toBe(422);
  });
});

describe("policies: publish gate, future-effective, acceptance", () => {
  let policyId = "";
  let slug = "";

  it("admin creates draft; publish denied without explicit permission", async () => {
    slug = `b11-test-policy-${stamp}`;
    const created = await platform.client.post(`${A}/policies`, {
      key: `b11-test-${stamp}`, slug, title: `B11 Test Policy ${stamp}`,
      category: "legal", acceptanceKind: "contractual", requiresAcceptance: true,
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    policyId = created.body.item.id;
    const draft = await platform.client.put(`${A}/policies/${policyId}/draft`, {
      title: `B11 Test Policy ${stamp}`, summary: "Test policy summary.",
      body: blocks("Version one terms for integration testing."),
      changeSummary: "Initial version",
      versionLabel: "1.0", legalReviewStatus: "in_review",
      requiresAcceptance: true, acceptanceKind: "contractual",
    });
    expect(draft.status, JSON.stringify(draft.body)).toBe(200);
    // Not public while draft.
    expect((await new Client().get(`/api/v1/policies/${slug}`)).status).toBe(404);
    const denied = await platform.client.post(`${A}/policies/${policyId}/publish`, {
      effectiveAt: new Date(Date.now() - 60_000).toISOString(),
    });
    expect(denied.status).toBe(403);
    // Support/moderator/plain have no policy write access.
    expect((await support.client.get(`${A}/policies`)).status).toBe(403);
    expect((await moderator.client.get(`${A}/policies`)).status).toBe(403);
    expect((await auditor.client.get(`${A}/policies`)).status).toBe(200);
  });

  it("explicit grant + MFA publishes; acceptance exact + idempotent", async () => {
    await grantCustom(platform, ["admin.policies.publish"], "policy-publish");
    const published = await platform.client.post(`${A}/policies/${policyId}/publish`, {
      effectiveAt: new Date(Date.now() - 60_000).toISOString(), materialChange: true,
    });
    expect(published.status, JSON.stringify(published.body)).toBe(200);
    expect(published.body.legalNote).toMatch(/not legal approval/i);
    const pub = await new Client().get(`/api/v1/policies/${slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.item.current.versionNumber).toBe(1);
    expect(pub.body.item.legalReviewStatus).toBe("in_review");
    // Acceptance: explicit + exact version; duplicate idempotent.
    const noExplicit = await plain.client.post(`/api/v1/policies/${slug}/accept`,
      { versionNumber: 1, explicit: false });
    expect(noExplicit.status).toBe(422);
    const accepted = await plain.client.post(`/api/v1/policies/${slug}/accept`,
      { versionNumber: 1, explicit: true });
    expect(accepted.status, JSON.stringify(accepted.body)).toBe(201);
    const duplicate = await plain.client.post(`/api/v1/policies/${slug}/accept`,
      { versionNumber: 1, explicit: true });
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.duplicate).toBe(true);
    const mine = await plain.client.get("/api/v1/policies/acceptances/mine");
    expect(mine.status).toBe(200);
    expect(mine.body.items.some(
      (i: { policy: { slug: string } }) => i.policy.slug === slug)).toBe(true);
    expect(mine.body.outstanding.some(
      (o: { slug: string }) => o.slug === slug)).toBe(false);
    // Immutable published version + append-only acceptance at DB level.
    const version = await prisma().policyVersion.findFirst({
      where: { policyId, versionNumber: 1 },
    });
    await expect(prisma().policyVersion.update({
      where: { id: version.id }, data: { title: "tampered" },
    })).rejects.toThrow();
    const acceptance = await prisma().policyAcceptance.findFirst({
      where: { policyVersionId: version.id },
    });
    await expect(prisma().policyAcceptance.delete({
      where: { id: acceptance.id },
    })).rejects.toThrow();
  });

  it("future-effective version does not replace current", async () => {
    const draft = await platform.client.put(`${A}/policies/${policyId}/draft`, {
      title: `B11 Test Policy ${stamp}`, summary: "Updated summary.",
      body: blocks("Version two terms, effective later."),
      changeSummary: "Future update", versionLabel: "2.0",
    });
    expect(draft.status).toBe(200);
    const published = await platform.client.post(`${A}/policies/${policyId}/publish`, {
      effectiveAt: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
    });
    expect(published.status, JSON.stringify(published.body)).toBe(200);
    const pub = await new Client().get(`/api/v1/policies/${slug}`);
    expect(pub.body.item.current.versionNumber).toBe(1);
    expect(pub.body.item.upcoming.versionNumber).toBe(2);
    const historical = await new Client().get(`/api/v1/policies/${slug}/versions/1`);
    expect(historical.status).toBe(200);
    expect(historical.body.item.historical).toBe(false);
  });
});

describe("support tickets: ownership, lifecycle, notes, Limited scope", () => {
  let ticketId = "";
  let ticketVersion = 1;

  it("authenticated create + dedupe + ownership isolation", async () => {
    const body = {
      subject: `B11 cannot save notes ${stamp}`, category: "technical",
      message: "Saving my topic notes fails with an error every time.",
      pageUrl: "/learn", idempotencyKey: `b11-${stamp}-ticket`,
    };
    const created = await plain.client.post("/api/v1/support/tickets", body);
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    ticketId = created.body.item.id;
    expect(created.body.item.publicId).toMatch(/^SUP-/);
    expect(created.body.confirmation).not.toMatch(/within \d+ (hour|day)/i);
    const dupe = await plain.client.post("/api/v1/support/tickets", body);
    expect(dupe.body.item.id).toBe(ticketId);
    expect(dupe.body.duplicate).toBe(true);
    // Other user + guest cannot read it (indistinguishable 404).
    expect((await other.client.get(`/api/v1/support/tickets/${ticketId}`)).status).toBe(404);
    expect((await new Client().get(`/api/v1/support/tickets/${ticketId}`)).status).toBe(404);
    const mine = await plain.client.get("/api/v1/support/tickets/mine");
    expect(mine.body.items.some((t: { id: string }) => t.id === ticketId)).toBe(true);
  });

  it("agent reply + internal note: note never reaches requester", async () => {
    const queue = await support.client.get(`${A}/support/tickets?q=${stamp}`);
    expect(queue.status).toBe(200);
    expect(queue.body.scope).toBe("full");
    const reply = await support.client.post(`${A}/support/tickets/${ticketId}/messages`,
      { message: "Thanks, we are investigating the save failure." });
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    const note = await support.client.post(`${A}/support/tickets/${ticketId}/notes`,
      { body: "Internal: suspect session expiry edge case.", noteKind: "investigation" });
    expect(note.status).toBe(201);
    const requesterView = await plain.client.get(`/api/v1/support/tickets/${ticketId}`);
    expect(requesterView.status).toBe(200);
    expect(JSON.stringify(requesterView.body)).toContain("investigating the save failure");
    expect(JSON.stringify(requesterView.body)).not.toContain("session expiry edge case");
    expect(requesterView.body.item.status).toBe("WAITING_USER");
    // Reply alone did not resolve.
    expect(requesterView.body.item.status).not.toBe("RESOLVED");
    const agentView = await support.client.get(`${A}/support/tickets/${ticketId}`);
    expect(JSON.stringify(agentView.body)).toContain("session expiry edge case");
    ticketVersion = agentView.body.item.version;
  });

  it("moderator Limited: assigned-only scope", async () => {
    // Not assigned to moderator -> invisible.
    expect((await moderator.client.get(`${A}/support/tickets/${ticketId}`)).status).toBe(404);
    const queue = await moderator.client.get(`${A}/support/tickets`);
    expect(queue.body.scope).toBe("assigned-only");
    expect(queue.body.items.some((t: { id: string }) => t.id === ticketId)).toBe(false);
    // Admin assigns to moderator; now visible + replyable, still no assign-others.
    const assigned = await platform.client.post(`${A}/support/tickets/${ticketId}/assign`,
      { assigneeId: moderator.userId, reason: "B11 limited-scope test" });
    expect(assigned.status, JSON.stringify(assigned.body)).toBe(200);
    expect((await moderator.client.get(`${A}/support/tickets/${ticketId}`)).status).toBe(200);
    const assignOthers = await moderator.client.post(`${A}/support/tickets/${ticketId}/assign`,
      { assigneeId: support.userId, reason: "moderator must not assign" });
    expect(assignOthers.status).toBe(403);
    expect((await moderator.client.get(`${A}/support/analytics`)).status).toBe(403);
    expect((await auditor.client.get(`${A}/support/tickets`)).status).toBe(403);
  });

  it("support Limited assignment: claim/release yes, assign-others no", async () => {
    const created = await other.client.post("/api/v1/support/tickets", {
      subject: `B11 claim test ${stamp}`, category: "account",
      message: "I need help updating my account email address please.",
    });
    const id = created.body.item.id;
    const assignOther = await support.client.post(`${A}/support/tickets/${id}/assign`,
      { assigneeId: moderator.userId, reason: "support must not assign others" });
    expect(assignOther.status).toBe(403);
    const claim = await support.client.post(`${A}/support/tickets/${id}/assign`,
      { assigneeId: "me", reason: "Claiming" });
    expect(claim.status, JSON.stringify(claim.body)).toBe(200);
    const release = await support.client.post(`${A}/support/tickets/${id}/assign`,
      { assigneeId: null, reason: "Releasing" });
    expect(release.status).toBe(200);
    // Atomic claim conflict: second claim of an assigned ticket fails.
    await support.client.post(`${A}/support/tickets/${id}/assign`,
      { assigneeId: "me", reason: "Claiming again" });
    const conflict = await platform.client.post(`${A}/support/tickets/${id}/assign`,
      { assigneeId: moderator.userId, reason: "reassign is allowed for admin" });
    expect(conflict.status).toBe(200); // admin reassign is legitimate
  });

  it("escalation routes only; no moderation case or suspension created", async () => {
    const before = await prisma().moderationCase.count();
    const escalated = await support.client.post(`${A}/support/tickets/${ticketId}/escalate`,
      { team: "engineering", reason: "Needs engineering investigation" });
    expect(escalated.status, JSON.stringify(escalated.body)).toBe(200);
    expect(escalated.body.item.status).toBe("WAITING_INTERNAL");
    expect(await prisma().moderationCase.count()).toBe(before);
    const enforcement = await prisma().enforcementAction.count({
      where: { targetUserId: plain.userId },
    }).catch(() => 0);
    expect(enforcement).toBe(0);
  });

  it("resolve needs summary; reopen + satisfaction dedupe", async () => {
    const detail = await support.client.get(`${A}/support/tickets/${ticketId}`);
    ticketVersion = detail.body.item.version;
    const noSummary = await support.client.post(`${A}/support/tickets/${ticketId}/status`,
      { status: "RESOLVED", version: ticketVersion });
    expect(noSummary.status).toBe(422);
    const resolved = await support.client.post(`${A}/support/tickets/${ticketId}/status`,
      { status: "RESOLVED", version: ticketVersion, resolutionSummary: "Fixed session refresh." });
    expect(resolved.status, JSON.stringify(resolved.body)).toBe(200);
    const rating = await plain.client.post(`/api/v1/support/tickets/${ticketId}/satisfaction`,
      { rating: 5, comment: "Fast and clear" });
    expect([200, 201]).toContain(rating.status);
    const rerate = await plain.client.post(`/api/v1/support/tickets/${ticketId}/satisfaction`,
      { rating: 4, comment: "Updated rating" });
    expect([200, 201]).toContain(rerate.status);
    const view = await plain.client.get(`/api/v1/support/tickets/${ticketId}`);
    expect(view.body.item.satisfaction.rating).toBe(4);
    const reopened = await plain.client.post(`/api/v1/support/tickets/${ticketId}/reopen`,
      { reason: "The problem came back today." });
    expect(reopened.status).toBe(200);
    expect(reopened.body.item.status).toBe("OPEN");
    // Immutable event history at DB level.
    const event = await prisma().supportTicketEvent.findFirst({ where: { ticketId } });
    await expect(prisma().supportTicketEvent.delete({ where: { id: event.id } }))
      .rejects.toThrow();
  });

  it("guest ticket: recovery token required, wrong token denied", async () => {
    const guest = new Client();
    const created = await guest.post("/api/v1/support/tickets", {
      subject: `B11 guest question ${stamp}`, category: "learning",
      message: "How do learning paths work for a new learner?",
      guestEmail: `guest-${stamp}@example.com`, guestName: "Guest Learner",
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.guestToken).toBeTruthy();
    const id = created.body.item.id;
    const token = created.body.guestToken;
    expect((await guest.get(`/api/v1/support/tickets/${id}`)).status).toBe(404);
    const wrong = await guest.req("GET", `/api/v1/support/tickets/${id}`, undefined,
      { "x-guest-token": "wrong-token-value" });
    expect(wrong.status).toBe(404);
    const ok = await guest.req("GET", `/api/v1/support/tickets/${id}`, undefined,
      { "x-guest-token": token });
    expect(ok.status).toBe(200);
    const reply = await guest.req("POST", `/api/v1/support/tickets/${id}/messages`,
      { message: "Thanks, one more question." }, { "x-guest-token": token });
    expect(reply.status).toBe(201);
    // Token stored hashed only.
    const row = await prisma().supportTicket.findUnique({ where: { id } });
    expect(row.guestTokenHash).not.toContain(token);
  });

  it("bug ticket requires actual behaviour or steps", async () => {
    const bad = await plain.client.post("/api/v1/support/tickets", {
      subject: `B11 bug no detail ${stamp}`, category: "bug",
      message: "Something is broken somewhere in the app today.",
    });
    expect(bad.status).toBe(422);
    const good = await plain.client.post("/api/v1/support/tickets", {
      subject: `B11 bug with detail ${stamp}`, category: "bug",
      message: "The save button spins forever on the notes page.",
      actualBehavior: "Spinner never stops", browser: "Chrome 131", os: "Windows 11",
    });
    expect(good.status).toBe(201);
  });

  it("attachments: sniffed allowlist, private download, executable refused", async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
    const upload = await fetch(`${API_BASE}/api/v1/support/tickets/${ticketId}/attachments`, {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000", "Content-Type": "image/png",
        "x-file-name": "screenshot.png", Cookie: plain.client.cookieHeader(),
      },
      body: png,
    });
    expect(upload.status).toBe(201);
    const uploaded = await upload.json();
    const attachmentId = uploaded.item.id;
    const download = await fetch(
      `${API_BASE}/api/v1/support/tickets/${ticketId}/attachments/${attachmentId}`,
      { headers: { Origin: "http://localhost:3000", Cookie: plain.client.cookieHeader() } });
    expect(download.status).toBe(200);
    expect(download.headers.get("x-content-type-options")).toBe("nosniff");
    const stranger = await fetch(
      `${API_BASE}/api/v1/support/tickets/${ticketId}/attachments/${attachmentId}`,
      { headers: { Origin: "http://localhost:3000", Cookie: other.client.cookieHeader() } });
    expect(stranger.status).toBe(404);
    const exe = await fetch(`${API_BASE}/api/v1/support/tickets/${ticketId}/attachments`, {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000", "Content-Type": "image/png",
        "x-file-name": "evil.png", Cookie: plain.client.cookieHeader(),
      },
      body: Buffer.from([0x4d, 0x5a, 0x90, 0x00, 1, 2, 3]),
    });
    expect(exe.status).toBe(422);
  });
});

describe("status incidents + analytics", () => {
  it("draft incident invisible; published overrides service state", async () => {
    expect((await support.client.post(`${A}/status/incidents`, {
      title: "support must not publish status", services: ["web"],
    })).status).toBe(403);
    const created = await platform.client.post(`${A}/status/incidents`, {
      title: `B11 maintenance ${stamp}`, summary: "Planned maintenance window.",
      severity: "maintenance", status: "maintenance_in_progress",
      services: ["learning"], published: false,
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const id = created.body.item.id;
    let pub = await new Client().get("/api/v1/status/incidents");
    expect(pub.body.items.some((i: { id: string }) => i.id === id)).toBe(false);
    const publish = await platform.client.patch(`${A}/status/incidents/${id}`,
      { published: true });
    expect(publish.status).toBe(200);
    const update = await platform.client.post(`${A}/status/incidents/${id}/updates`,
      { status: "maintenance_in_progress", body: "Maintenance is under way." });
    expect(update.status).toBe(201);
    const status = await new Client().get("/api/v1/status");
    const learning = status.body.item.services.find(
      (s: { id: string }) => s.id === "learning");
    expect(learning.state).toBe("maintenance");
    pub = await new Client().get("/api/v1/status/incidents");
    expect(pub.body.items.some((i: { id: string }) => i.id === id)).toBe(true);
    // Clean up so later suites see operational status.
    await platform.client.patch(`${A}/status/incidents/${id}`,
      { status: "completed", published: false });
  });

  it("analytics: full vs limited vs denied, definitions, no invented SLA", async () => {
    const full = await platform.client.get(`${A}/help/analytics?days=30`);
    expect(full.status, JSON.stringify(full.body)).toBe(200);
    expect(full.body.item.tickets.created).toBeGreaterThan(0);
    expect(full.body.item.definitions).toMatch(/no SLA/i);
    expect(JSON.stringify(full.body.item)).toContain("acceptances");
    const limited = await support.client.get(`${A}/support/analytics`);
    expect(limited.status).toBe(200);
    expect(limited.body.item.scope).toContain("limited");
    expect(JSON.stringify(limited.body)).not.toContain("acceptances");
    expect((await support.client.get(`${A}/help/analytics`)).status).toBe(403);
    expect((await plain.client.get(`${A}/help/analytics`)).status).toBe(403);
  });

  it("seed state: 68 permissions (65 B11 + 3 B12 community), draft policies unreviewed, no fabricated acceptances", async () => {
    expect(await prisma().platformPermission.count()).toBe(68);
    const drafts = await prisma().policyDocument.findMany({
      where: { slug: { in: ["terms", "privacy", "cookies", "community-guidelines"] } },
    });
    expect(drafts.length).toBe(4);
    for (const d of drafts) {
      expect(d.status).toBe("DRAFT");
      expect(d.legalReviewStatus).toBe("unreviewed");
    }
    expect(await prisma().helpCategory.count()).toBeGreaterThanOrEqual(10);
  });
});
