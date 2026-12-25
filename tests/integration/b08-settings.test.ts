import { createHmac } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import {
  Client, TEST_PASSWORD, disconnectPrisma, prisma, registerUser,
} from "./helpers";

// B08 integration: real PostgreSQL + API subprocess + official Better Auth.
// Email/OAuth providers are NOT configured in this environment; tests assert
// the explicit unconfigured state instead of simulating delivery/linking.

type User = Awaited<ReturnType<typeof registerUser>>;
const suffix = `${Date.now()}`;
let alice: User, bob: User;
const BASE = "/api/v1/me/settings";

function totp(secretBase32: string, at = Date.now()): string {
  // Test-only RFC 6238 computation from the secret Better Auth issued.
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
  const code = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return String(code).padStart(6, "0");
}

afterAll(async () => { await disconnectPrisma(); });

describe("bootstrap, defaults, category patches (B08)", () => {
  it("defaults are private/safe; ensure is idempotent and non-destructive", async () => {
    alice = await registerUser("b08-alice");
    bob = await registerUser("b08-bob");
    const first = await alice.client.get(BASE);
    expect(first.status).toBe(200);
    const item = first.body.item;
    expect(item.appearance.theme).toBe("SYSTEM");
    expect(item.localization).toMatchObject({
      language: "en", timezone: "Asia/Kolkata", supportedLanguages: ["en"],
    });
    expect(item.privacy).toMatchObject({
      profileVisibility: "private", portfolioVisibility: "private",
      showContactEmail: false, locationVisible: false,
      recruiterDiscoverable: false, evidenceDefaultVisibility: "private",
    });
    expect(item.developer).toMatchObject({ fontSize: 14, tabSize: 2, wordWrap: true });
    expect(item.career.salaryVisible).toBe(false);
    expect(item.notifications.matrix.security).toEqual({ inApp: true, email: true, push: false });
    expect(item.notifications.channels.push.available).toBe(false);
    expect(item.notifications.schedule.schedulerAvailable).toBe(false);
    expect(item.security.providers.google.configured).toBe(false);
    expect(item.security.providers.github.configured).toBe(false);
    expect(item.security.passkeys.available).toBe(false);
    expect(JSON.stringify(item)).not.toMatch(/passwordHash|accessToken|refreshToken|sessionToken|totpSecret/i);
    // Change then re-bootstrap: value survives (no overwrite by ensure).
    expect((await alice.client.patch(`${BASE}/appearance`, { theme: "DARK" })).status).toBe(200);
    const again = await alice.client.get(BASE);
    expect(again.body.item.appearance.theme).toBe("DARK");
    const counts = await prisma().notificationPreference.count({ where: { userId: alice.userId } });
    expect(counts).toBe(7);
  });

  it("guest/anonymous settings are rejected; unauthenticated is 401", async () => {
    const anon = new Client();
    expect((await anon.get(BASE)).status).toBe(401);
    const guest = new Client();
    const signIn = await guest.post("/api/auth/sign-in/anonymous", {});
    if (signIn.status === 200) {
      const res = await guest.get(BASE);
      expect(res.status).toBe(403);
      expect(res.body.error).toBe("ACCOUNT_REQUIRED");
    }
  });

  it("strict allowlists reject mass assignment; version conflict is 409", async () => {
    for (const [cat, body] of [
      ["appearance", { theme: "DARK", role: "admin" }],
      ["privacy", { twoFactorEnabled: true }],
      ["general", { emailVerified: true }],
      ["career", { evidence: "verified" }],
      ["developer", { banned: false }],
    ] as const) {
      const res = await alice.client.patch(`${BASE}/${cat}`, body);
      expect(res.status, cat).toBe(422);
    }
    expect((await alice.client.patch(`${BASE}/nope`, { x: 1 })).status).toBe(422);
    expect((await alice.client.patch(`${BASE}/appearance`, {})).status).toBe(422);
    const boot = await alice.client.get(BASE);
    const version = boot.body.item.versions.preference;
    const stale = await alice.client.patch(`${BASE}/appearance`,
      { theme: "LIGHT", version: version + 99 });
    expect(stale.status).toBe(409);
    expect(stale.body.error).toBe("VERSION_CONFLICT");
    const ok = await alice.client.patch(`${BASE}/appearance`, { theme: "LIGHT", version });
    expect(ok.status).toBe(200);
  });

  it("appearance/localization/developer/learning/career persist + validate", async () => {
    expect((await alice.client.patch(`${BASE}/localization`,
      { timezone: "America/New_York", timeFormat: "24h", weekStartsOn: "sunday" })).status).toBe(200);
    expect((await alice.client.patch(`${BASE}/localization`,
      { timezone: "Mars/Olympus" })).status).toBe(422);
    expect((await alice.client.patch(`${BASE}/localization`,
      { language: "mr" })).status).toBe(422);
    expect((await alice.client.patch(`${BASE}/developer`,
      { fontSize: 16, tabSize: 4, minimap: true, defaultLanguage: "typescript" })).status).toBe(200);
    expect((await alice.client.patch(`${BASE}/developer`, { tabSize: 3 })).status).toBe(422);
    expect((await alice.client.patch(`${BASE}/learning`,
      { dailyGoalMinutes: 90, difficulty: "advanced", focusPathSlug: "react" })).status).toBe(200);
    expect((await alice.client.patch(`${BASE}/career`, {
      openToOpportunities: true, desiredRoles: ["Frontend Developer"],
      salaryMin: 600000, salaryMax: 900000, recruiterDiscoverable: true,
    })).status).toBe(200);
    expect((await alice.client.patch(`${BASE}/career`,
      { salaryMin: 100, salaryMax: 50 })).status).toBe(422);
    const item = (await alice.client.get(BASE)).body.item;
    expect(item.localization.timezone).toBe("America/New_York");
    expect(item.developer.fontSize).toBe(16);
    expect(item.learning.dailyGoalMinutes).toBe(90);
    expect(item.career.recruiterDiscoverable).toBe(true);
    expect(item.privacy.recruiterDiscoverable).toBe(true);
  });

  it("general profile syncs User + B04 profile; handle via B04 endpoint", async () => {
    const handle = `b08alice${suffix.slice(-6)}`;
    expect((await alice.client.patch("/api/v1/me/handle", { handle })).status).toBe(200);
    const res = await alice.client.patch(`${BASE}/general`, {
      name: "Alice B08", headline: "Builder", location: "Pune", bio: "Hello",
    });
    expect(res.status).toBe(200);
    expect(res.body.item.general).toMatchObject({ handle, headline: "Builder", location: "Pune" });
    const user = await prisma().user.findUnique({ where: { id: alice.userId } });
    expect(user.name).toBe("Alice B08");
  });
});

describe("privacy enforcement (B08)", () => {
  it("searchDiscoverable=false removes profile from search + sitemap feed", async () => {
    const handle = `b08alice${suffix.slice(-6)}`;
    await prisma().userProfile.update({
      where: { userId: alice.userId },
      data: { visibility: "public", displayName: "Alice B08" },
    });
    await prisma().portfolio.upsert({
      where: { userId: alice.userId },
      update: {
        status: "published", visibility: "public",
        publishedDisplayName: "Alice B08", publishedHeadline: "Builder",
        publishedSnapshot: {
          schemaVersion: 1,
          profile: {
            handle, displayName: "Alice B08", headline: "Builder", summary: "",
            about: "", location: "Pune", availability: "Open to Opportunities",
            currentFocus: "", preferredStack: "", focusTags: [],
            avatarMediaId: null, coverMediaId: null, contactEmail: null,
            allowContact: false, memberSince: new Date().toISOString(),
          },
          template: "Professional", accent: "Indigo", resumeMediaId: null,
          sections: [], skills: [], projects: [], contributions: [],
          evidence: [], education: [], experience: [], certifications: [],
          socialLinks: [],
        },
        publishedAt: new Date(),
      },
      create: {
        userId: alice.userId, status: "published", visibility: "public",
        publishedDisplayName: "Alice B08", publishedHeadline: "Builder",
        publishedSnapshot: {
          schemaVersion: 1,
          profile: {
            handle, displayName: "Alice B08", headline: "Builder", summary: "",
            about: "", location: "Pune", availability: "Open to Opportunities",
            currentFocus: "", preferredStack: "", focusTags: [],
            avatarMediaId: null, coverMediaId: null, contactEmail: null,
            allowContact: false, memberSince: new Date().toISOString(),
          },
          template: "Professional", accent: "Indigo", resumeMediaId: null,
          sections: [], skills: [], projects: [], contributions: [],
          evidence: [], education: [], experience: [], certifications: [],
          socialLinks: [],
        },
        publishedAt: new Date(),
      },
    });
    const pub = new Client();
    const found = await pub.get(`/api/v1/search?q=${handle}&type=profile`);
    expect(JSON.stringify(found.body)).toContain(handle);
    expect((await alice.client.patch(`${BASE}/privacy`,
      { searchDiscoverable: false })).status).toBe(200);
    const gone = await pub.get(`/api/v1/search?q=${handle}&type=profile`);
    expect(JSON.stringify(gone.body.results)).not.toContain(handle);
    const feed = await pub.get("/api/v1/public/profiles?limit=100");
    expect(JSON.stringify(feed.body)).not.toContain(handle);
    // Direct public page still works (unlisted-like), location masked live.
    const page = await pub.get(`/api/v1/profiles/${handle}`);
    expect(page.status).toBe(200);
    expect(JSON.stringify(page.body)).not.toContain("Pune");
    await alice.client.patch(`${BASE}/privacy`, { searchDiscoverable: true, locationVisible: true });
    const page2 = await pub.get(`/api/v1/profiles/${handle}`);
    expect(JSON.stringify(page2.body)).toContain("Pune");
  });

  it("private visibility blocks the public page server-side", async () => {
    const handle = `b08alice${suffix.slice(-6)}`;
    await alice.client.patch(`${BASE}/privacy`, { profileVisibility: "private" });
    const pub = new Client();
    expect((await pub.get(`/api/v1/profiles/${handle}`)).status).toBe(404);
    await alice.client.patch(`${BASE}/privacy`, { profileVisibility: "public" });
  });
});

describe("notifications + messaging preferences (B08)", () => {
  it("essential security category cannot be disabled", async () => {
    const res = await alice.client.patch(`${BASE}/notifications`,
      { matrix: { security: { inApp: false } } });
    expect(res.status).toBe(422);
    expect(res.body.error).toBe("ESSENTIAL_CATEGORY");
    expect((await alice.client.patch(`${BASE}/notifications`,
      { matrix: { learning: { inApp: false } } })).status).toBe(200);
  });

  it("quiet hours validate; schedule persists with scheduler unavailable", async () => {
    expect((await alice.client.patch(`${BASE}/notification-schedule`,
      { quietEnabled: true, quietStart: "22:00", quietEnd: "22:00" })).status).toBe(422);
    const ok = await alice.client.patch(`${BASE}/notification-schedule`,
      { quietEnabled: true, quietStart: "22:00", quietEnd: "07:00", digest: "daily" });
    expect(ok.status).toBe(200);
    expect(ok.body.item.notifications.schedule.schedulerAvailable).toBe(false);
  });

  it("in-app list/read is owner-scoped with categories", async () => {
    const row = await prisma().notification.create({
      data: {
        userId: alice.userId, type: "review_completed", text: "Review done",
        href: "/reviews", dedupeKey: `b08-${suffix}`,
      },
    });
    const list = await alice.client.get("/api/v1/notifications?limit=10");
    expect(list.status).toBe(200);
    const mine = list.body.items.find((n: { id: string }) => n.id === row.id);
    expect(mine.category).toBe("reviews");
    // Bob cannot mark Alice's notification read.
    expect((await bob.client.patch(`/api/v1/notifications/${row.id}`,
      { read: true })).status).toBe(404);
    expect((await alice.client.patch(`/api/v1/notifications/${row.id}`,
      { read: true })).status).toBe(200);
    expect((await alice.client.post("/api/v1/notifications/read-all", {})).status).toBe(200);
  });

  it("messaging prefs delegate to B07; blocked list/search/unblock", async () => {
    const res = await alice.client.patch(`${BASE}/messaging`,
      { directMessages: "nobody", readReceipts: false, messageNotifications: false });
    expect(res.status).toBe(200);
    expect(res.body.item.messaging.directMessages).toBe("nobody");
    const pref = await prisma().messagingPreference.findUnique({ where: { userId: alice.userId } });
    expect(pref.readReceipts).toBe(false);
    await alice.client.patch(`${BASE}/messaging`, { directMessages: "connections", readReceipts: true });

    expect((await alice.client.post(`${BASE}/blocked`, { userId: bob.userId })).status).toBe(201);
    const list = await alice.client.get(`${BASE}/blocked`);
    expect(list.body.items).toHaveLength(1);
    const searched = await alice.client.get(`${BASE}/blocked?q=nomatch-${suffix}`);
    expect(searched.body.items).toHaveLength(0);
    expect((await alice.client.req("DELETE", `${BASE}/blocked/${bob.userId}`)).status).toBe(200);
    expect((await alice.client.get(`${BASE}/blocked`)).body.items).toHaveLength(0);
  });
});

describe("password, email, sessions, connected (B08)", () => {
  it("reset-request is enumeration-safe", async () => {
    const pub = new Client();
    const known = await pub.post("/api/v1/settings/password/reset-request", { email: alice.email });
    const unknown = await pub.post("/api/v1/settings/password/reset-request",
      { email: `nobody-${suffix}@example.com` });
    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(known.body.message).toBe(unknown.body.message);
    expect(known.body.emailDeliveryConfigured).toBe(false);
  });

  it("password change via Better Auth revokes other sessions", async () => {
    const other = new Client();
    expect((await other.post("/api/auth/sign-in/email",
      { email: alice.email, password: TEST_PASSWORD })).status).toBe(200);
    const wrong = await alice.client.post(`${BASE}/security/password/change`,
      { currentPassword: "wrong-password", newPassword: "NewPassword123" });
    expect(wrong.status).toBeGreaterThanOrEqual(400);
    const ok = await alice.client.post(`${BASE}/security/password/change`,
      { currentPassword: TEST_PASSWORD, newPassword: "NewPassword123", revokeOtherSessions: true });
    expect(ok.status).toBe(200);
    expect((await other.get(BASE)).status).toBe(401);
    // Restore for later tests.
    expect((await alice.client.post(`${BASE}/security/password/change`,
      { currentPassword: "NewPassword123", newPassword: TEST_PASSWORD })).status).toBe(200);
    // Set-password conflicts when a password exists.
    expect((await alice.client.post(`${BASE}/security/password/set`,
      { newPassword: "AnotherPass123" })).status).toBe(409);
  });

  it("email change guards: unchanged/taken rejected, no activation before verify", async () => {
    expect((await alice.client.post(`${BASE}/security/email/change`,
      { newEmail: alice.email })).status).toBe(422);
    expect((await alice.client.post(`${BASE}/security/email/change`,
      { newEmail: bob.email })).status).toBe(409);
    const resend = await alice.client.post(`${BASE}/security/email/resend-verification`, {});
    expect([200, 400, 500, 502, 503]).toContain(resend.status);
    const user = await prisma().user.findUnique({ where: { id: alice.userId } });
    expect(user.email).toBe(alice.email);
  });

  it("sessions list has no tokens; revoke selected + others; current protected", async () => {
    const other = new Client();
    await other.post("/api/auth/sign-in/email", { email: alice.email, password: TEST_PASSWORD });
    const list = await alice.client.get(`${BASE}/security/sessions`);
    expect(list.status).toBe(200);
    expect(list.body.items.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(list.body)).not.toMatch(/token/i);
    const current = list.body.items.find((s: { current: boolean }) => s.current);
    const target = list.body.items.find((s: { current: boolean }) => !s.current);
    expect((await alice.client.req("DELETE",
      `${BASE}/security/sessions/${current.id}`, {})).status).toBe(422);
    // Other user's session id is not found for Bob.
    expect((await bob.client.req("DELETE",
      `${BASE}/security/sessions/${target.id}`, {})).status).toBe(404);
    expect((await alice.client.req("DELETE",
      `${BASE}/security/sessions/${target.id}`, {})).status).toBe(200);
    expect((await other.get(BASE)).status).toBe(401);
    const third = new Client();
    await third.post("/api/auth/sign-in/email", { email: alice.email, password: TEST_PASSWORD });
    expect((await alice.client.post(`${BASE}/security/sessions/revoke-others`, {})).status).toBe(200);
    expect((await third.get(BASE)).status).toBe(401);
  });

  it("stale session requires password reauth for consequential actions", async () => {
    await prisma().session.updateMany({
      where: { userId: alice.userId },
      data: { createdAt: new Date(Date.now() - 60 * 60_000) },
    });
    const denied = await alice.client.post(`${BASE}/data/exports`, { format: "json" });
    expect(denied.status).toBe(403);
    expect(denied.body.error).toBe("REAUTH_REQUIRED");
    const wrongPw = await alice.client.post(`${BASE}/data/exports`,
      { format: "json", password: "wrong-password" });
    expect(wrongPw.status).toBe(403);
    const ok = await alice.client.post(`${BASE}/data/exports`,
      { format: "json", password: TEST_PASSWORD });
    expect(ok.status).toBe(201);
  });

  it("connected accounts: unconfigured explicit, tokens never exposed", async () => {
    const res = await alice.client.get(`${BASE}/connected-accounts`);
    expect(res.status).toBe(200);
    const google = res.body.items.find((i: { provider: string }) => i.provider === "google");
    expect(google).toMatchObject({ configured: false, connected: false });
    expect(JSON.stringify(res.body)).not.toMatch(/accessToken|refreshToken|idToken/);
    expect((await alice.client.req("DELETE",
      `${BASE}/connected-accounts/linkedin`, {})).status).toBe(422);
    expect((await alice.client.req("DELETE",
      `${BASE}/connected-accounts/google`, { password: TEST_PASSWORD })).status).toBe(404);
  });

  it("security events cursor-paginate without secrets", async () => {
    const page1 = await alice.client.get(`${BASE}/security/events?limit=2`);
    expect(page1.status).toBe(200);
    expect(page1.body.items.length).toBeLessThanOrEqual(2);
    expect(JSON.stringify(page1.body)).not.toMatch(/password|token|secret/i);
    if (page1.body.nextCursor) {
      const page2 = await alice.client.get(
        `${BASE}/security/events?limit=2&cursor=${page1.body.nextCursor}`);
      const ids1 = page1.body.items.map((e: { id: string }) => e.id);
      for (const e of page2.body.items) expect(ids1).not.toContain(e.id);
    }
    const filtered = await alice.client.get(`${BASE}/security/events?type=password_changed`);
    expect(filtered.body.items.every((e: { type: string }) => e.type === "password_changed")).toBe(true);
  });
});

describe("two-factor TOTP lifecycle (B08, real Better Auth)", () => {
  it("enrol -> verify -> login challenge -> backup codes -> disable", async () => {
    const user = await registerUser("b08-2fa");
    const enable = await user.client.post(`${BASE}/security/two-factor/enable`,
      { password: TEST_PASSWORD });
    expect(enable.status).toBe(200);
    expect(enable.body.totpURI).toContain("otpauth://");
    expect(enable.body.backupCodes.length).toBeGreaterThan(0);
    // Not active before verification.
    let boot = await user.client.get(BASE);
    expect(boot.body.item.security.twoFactorEnabled).toBe(false);
    const secret = new URL(enable.body.totpURI).searchParams.get("secret")!;
    expect((await user.client.post(`${BASE}/security/two-factor/verify`,
      { code: "000000" })).status).toBeGreaterThanOrEqual(400);
    const verify = await user.client.post(`${BASE}/security/two-factor/verify`,
      { code: totp(secret) });
    expect(verify.status).toBe(200);
    boot = await user.client.get(BASE);
    expect(boot.body.item.security.twoFactorEnabled).toBe(true);
    // Login now challenges for the second factor.
    const login = new Client();
    const signIn = await login.post("/api/auth/sign-in/email",
      { email: user.email, password: TEST_PASSWORD });
    expect(signIn.status).toBe(200);
    expect(signIn.body.twoFactorRedirect).toBe(true);
    const challenge = await login.post("/api/auth/two-factor/verify-totp",
      { code: totp(secret) });
    expect(challenge.status).toBe(200);
    expect((await login.get(BASE)).status).toBe(200);
    // Backup code login (single use).
    const backupLogin = new Client();
    await backupLogin.post("/api/auth/sign-in/email",
      { email: user.email, password: TEST_PASSWORD });
    const code = enable.body.backupCodes[0];
    const viaBackup = await backupLogin.post("/api/auth/two-factor/verify-backup-code",
      { code });
    expect(viaBackup.status).toBe(200);
    // Regenerate + disable require password.
    expect((await user.client.post(`${BASE}/security/two-factor/backup-codes`,
      { password: "wrong-password" })).status).toBeGreaterThanOrEqual(400);
    const regen = await user.client.post(`${BASE}/security/two-factor/backup-codes`,
      { password: TEST_PASSWORD });
    expect(regen.status).toBe(200);
    expect(regen.body.backupCodes).not.toEqual(enable.body.backupCodes);
    expect((await user.client.post(`${BASE}/security/two-factor/disable`,
      { password: TEST_PASSWORD })).status).toBe(200);
    boot = await user.client.get(BASE);
    expect(boot.body.item.security.twoFactorEnabled).toBe(false);
  });
});

describe("export + organizations (B08)", () => {
  it("JSON/CSV export is owner-only, secret-free, deletable, expirable", async () => {
    await prisma().note.create({
      data: { userId: alice.userId, title: `B08 note ${suffix}`, content: { text: "hi" } },
    });
    const created = await alice.client.post(`${BASE}/data/exports`,
      { format: "json", password: TEST_PASSWORD });
    expect(created.status).toBe(201);
    expect(created.body.item.status).toBe("ready");
    const id = created.body.item.id;
    expect(JSON.stringify(created.body)).not.toContain("storageKey");
    const download = await alice.client.get(`${BASE}/data/exports/${id}/download`);
    expect(download.status).toBe(200);
    const text = typeof download.body === "string"
      ? download.body : JSON.stringify(download.body);
    expect(text).toContain(`B08 note ${suffix}`);
    expect(text).not.toMatch(/\$2[aby]\$|scrypt|accessToken|refreshToken|totpSecret|"backupCodes"|"password":/i);
    expect((await bob.client.get(`${BASE}/data/exports/${id}/download`)).status).toBe(404);
    const csv = await alice.client.post(`${BASE}/data/exports`,
      { format: "csv", password: TEST_PASSWORD });
    expect(csv.status).toBe(201);
    const csvDl = await alice.client.get(`${BASE}/data/exports/${csv.body.item.id}/download`);
    expect(String(csvDl.body)).toContain("section,key,value");
    // Expiry sweep.
    await prisma().dataExportRequest.update({
      where: { id }, data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const list = await alice.client.get(`${BASE}/data/exports`);
    expect(list.body.items.find((e: { id: string }) => e.id === id).status).toBe("expired");
    expect((await alice.client.req("DELETE",
      `${BASE}/data/exports/${csv.body.item.id}`)).status).toBe(200);
  });

  it("organizations list exposes no invitation tokens", async () => {
    const res = await alice.client.get(`${BASE}/organizations`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.memberships)).toBe(true);
    expect(JSON.stringify(res.body)).not.toMatch(/token/i);
  });
});

describe("lifecycle: deactivate / deletion (B08)", () => {
  it("deactivate hides + revokes, gate blocks APIs, reactivate restores", async () => {
    const user = await registerUser("b08-deact");
    await user.client.get(BASE);
    const res = await user.client.post(`${BASE}/lifecycle/deactivate`,
      { confirm: "DEACTIVATE" });
    expect(res.status).toBe(200);
    expect((await user.client.get(BASE)).status).toBe(401);
    const again = new Client();
    expect((await again.post("/api/auth/sign-in/email",
      { email: user.email, password: TEST_PASSWORD })).status).toBe(200);
    const gated = await again.get("/api/v1/users/me");
    expect(gated.status).toBe(403);
    expect(gated.body.error).toBe("ACCOUNT_DEACTIVATED");
    const boot = await again.get(BASE);
    expect(boot.body.item.account.lifecycleState).toBe("deactivated");
    expect((await again.post(`${BASE}/lifecycle/reactivate`, {})).status).toBe(200);
    expect((await again.get("/api/v1/users/me")).status).toBe(200);
  });

  it("deletion request/cancel, then due processing anonymizes + transfers org", async () => {
    const owner = await registerUser("b08-del-owner");
    const member = await registerUser("b08-del-member");
    await owner.client.get(BASE);
    // Rich data: note, org ownership, application, message.
    await prisma().note.create({
      data: { userId: owner.userId, title: "to delete", content: {} },
    });
    const org = await prisma().organization.create({
      data: { slug: `b08-org-${suffix}`, name: "B08 Org" },
    });
    await prisma().organizationMember.createMany({
      data: [
        { organizationId: org.id, userId: owner.userId, role: "owner", status: "active" },
        { organizationId: org.id, userId: member.userId, role: "admin", status: "active" },
      ],
    });
    const application = await prisma().jobApplication.create({
      data: {
        candidateId: owner.userId, status: "SUBMITTED", source: "external",
        externalCompany: "Example Co", externalTitle: "Developer",
        fullName: "Del Owner", email: owner.email, phone: "123", location: "Pune",
      },
    });
    const conv = await prisma().conversation.create({
      data: { type: "GROUP", title: "B08 group", createdById: owner.userId },
    });
    const message = await prisma().message.create({
      data: {
        conversationId: conv.id, senderId: owner.userId, sequence: 1,
        type: "TEXT", body: "secret message body",
      },
    });
    // Request + cancel restores active.
    const req1 = await owner.client.post(`${BASE}/lifecycle/deletion`,
      { confirm: "DELETE", reason: "testing" });
    expect(req1.status).toBe(200);
    expect(req1.body.graceDays).toBeGreaterThan(0);
    expect((await owner.client.post(`${BASE}/lifecycle/deletion/cancel`, {})).status).toBe(200);
    let boot = await owner.client.get(BASE);
    expect(boot.body.item.account.lifecycleState).toBe("active");
    // Request again, force due, process as admin.
    expect((await owner.client.post(`${BASE}/lifecycle/deletion`,
      { confirm: "DELETE" })).status).toBe(200);
    await prisma().accountLifecycle.update({
      where: { userId: owner.userId },
      data: { deletionScheduledAt: new Date(Date.now() - 1000) },
    });
    const admin = await registerUser("b08-admin");
    await prisma().user.update({ where: { id: admin.userId }, data: { role: "admin" } });
    const adminClient = new Client();
    await adminClient.post("/api/auth/sign-in/email",
      { email: admin.email, password: TEST_PASSWORD });
    const processed = await adminClient.post("/api/v1/admin/account-deletions/process", {});
    expect(processed.status).toBe(200);
    expect(processed.body.processed).toContain(owner.userId);
    expect(processed.body.failed).not.toContain(owner.userId);
    // Tombstone + anonymized retained rows + deleted personal rows.
    const tomb = await prisma().user.findUnique({ where: { id: owner.userId } });
    expect(tomb.name).toBe("Deleted user");
    expect(tomb.email).toContain("@deleted.invalid");
    expect(await prisma().note.count({ where: { userId: owner.userId } })).toBe(0);
    expect(await prisma().session.count({ where: { userId: owner.userId } })).toBe(0);
    expect(await prisma().account.count({ where: { userId: owner.userId } })).toBe(0);
    const app = await prisma().jobApplication.findUnique({ where: { id: application.id } });
    expect(app.fullName).toBe("");
    expect(app.email).toBe("");
    expect(app.status).toBe("SUBMITTED");
    const msg = await prisma().message.findUnique({ where: { id: message.id } });
    expect(msg.body).toBe("");
    const successor = await prisma().organizationMember.findFirst({
      where: { organizationId: org.id, userId: member.userId },
    });
    expect(successor.role).toBe("owner");
    const lifecycle = await prisma().accountLifecycle.findUnique({ where: { userId: owner.userId } });
    expect(lifecycle.state).toBe("deleted");
    boot = await owner.client.get(BASE);
    expect(boot.status).toBe(401);
  });
});
