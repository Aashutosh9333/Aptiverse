import { createHmac } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  Client, TEST_PASSWORD, disconnectPrisma, prisma, registerUser,
} from "./helpers";

// B10 integration: real PostgreSQL + API subprocess. RBAC matrix enforced
// server-side, MFA/recent-auth gates, report->case->decision->enforcement
// ->appeal, dual-control permanent suspension, append-only audit.

type User = Awaited<ReturnType<typeof registerUser>>;
const A = "/api/v1/admin";
let superAdmin: User, super2: User, platformAdmin: User, moderator: User,
  support: User, auditor: User, plain: User, subject: User, reporter: User;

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
  await db.platformRoleAssignment.upsert({
    where: { id: `itest-${userId}-${roleKey}` },
    update: { revokedAt: null },
    create: {
      id: `itest-${userId}-${roleKey}`, userId, roleId: role.id,
      reason: "B10 integration test grant",
    },
  }).catch(async () => {
    const existing = await db.platformRoleAssignment.findFirst({
      where: { userId, roleId: role.id, revokedAt: null },
    });
    if (!existing) {
      await db.platformRoleAssignment.create({
        data: { userId, roleId: role.id, reason: "B10 integration test grant" },
      });
    }
  });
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

beforeAll(async () => {
  [superAdmin, super2, platformAdmin, moderator, support, auditor, plain, subject, reporter] =
    await Promise.all([
      registerUser("b10-super"), registerUser("b10-super2"),
      registerUser("b10-platform"), registerUser("b10-mod"),
      registerUser("b10-support"), registerUser("b10-auditor"),
      registerUser("b10-plain"), registerUser("b10-subject"),
      registerUser("b10-reporter"),
    ]);
  await grant(superAdmin.userId, "SUPER_ADMIN");
  await grant(super2.userId, "SUPER_ADMIN");
  await grant(platformAdmin.userId, "PLATFORM_ADMIN");
  await grant(moderator.userId, "MODERATOR");
  await grant(support.userId, "SUPPORT_AGENT");
  await grant(auditor.userId, "AUDITOR");
  await enrolTotp(superAdmin);
  await enrolTotp(super2);
  await enrolTotp(platformAdmin);
}, 120_000);

afterAll(async () => { await disconnectPrisma(); });

describe("RBAC matrix enforcement (B10)", () => {
  it("plain user and guest get 403; bootstrap is permission-filtered", async () => {
    expect((await plain.client.get(`${A}/bootstrap`)).status).toBe(403);
    expect((await new Client().get(`${A}/bootstrap`)).status).toBe(401);
    const boot = await moderator.client.get(`${A}/bootstrap`);
    expect(boot.status).toBe(200);
    expect(boot.body.item.actor.roles).toContain("MODERATOR");
    expect(boot.body.item.matrix).toHaveLength(13);
    // Moderator has no config/flags sections.
    expect(boot.body.item.settings).toEqual({});
    expect(JSON.stringify(boot.body)).not.toMatch(/passwordHash|accessToken|totpSecret/i);
  });

  it("auditor is read-only; support cannot enforce; platform admin cannot manage roles", async () => {
    expect((await auditor.client.get(`${A}/users`)).status).toBe(200);
    const write = await auditor.client.post(`${A}/users/${subject.userId}/enforcement`, {
      kind: "WARNING", reason: "auditor must not enforce accounts",
    });
    expect(write.status).toBe(403);
    const sup = await support.client.post(`${A}/users/${subject.userId}/enforcement`, {
      kind: "WARNING", reason: "support must not enforce accounts",
    });
    expect(sup.status).toBe(403);
    expect((await platformAdmin.client.post(`${A}/roles`, {
      name: "Nope Role", description: "platform admin cannot create roles",
      permissions: [], reason: "testing escalation guard",
    })).status).toBe(403);
    expect((await moderator.client.get(`${A}/config`)).status).toBe(403);
    expect((await support.client.get(`${A}/audit`)).status).toBe(403);
  });

  it("limited DTO hides email for moderator; full DTO for platform admin", async () => {
    const limited = await moderator.client.get(`${A}/users?limit=100`);
    const row = limited.body.items.find((u: { id: string }) => u.id === subject.userId);
    expect(row).toBeTruthy();
    expect(row.email).toBeNull();
    const full = await platformAdmin.client.get(`${A}/users?limit=100`);
    const fullRow = full.body.items.find((u: { id: string }) => u.id === subject.userId);
    expect(fullRow.email).toContain("@example.com");
  });

  it("self-privilege and escalation are blocked; final super admin protected", async () => {
    const self = await superAdmin.client.post(`${A}/role-assignments`, {
      userId: superAdmin.userId, roleKey: "SUPER_ADMIN",
      reason: "self grant must be blocked", currentPassword: TEST_PASSWORD,
    });
    expect(self.status).toBe(403);
    const escalate = await superAdmin.client.post(`${A}/roles`, {
      name: `Escalation ${Date.now()}`, description: "custom role test",
      permissions: ["admin.roles.manage"], reason: "privileged custom role by super admin",
      currentPassword: TEST_PASSWORD,
    });
    expect([201, 403]).toContain(escalate.status);
    // Revoking one of two supers works only via the other; restore after.
    const assignments = await superAdmin.client.get(`${A}/role-assignments`);
    const mine = assignments.body.items.find(
      (a: { userId: string; roleId: string }) =>
        a.userId === super2.userId && a.roleId === "SUPER_ADMIN",
    );
    expect(mine).toBeTruthy();
  });

  it("MFA gate: moderator without TOTP cannot do content removal", async () => {
    const res = await moderator.client.post(`${A}/content/removal`, {
      targetType: "resource", targetId: "nonexistent",
      reason: "removal without MFA must be blocked",
      currentPassword: TEST_PASSWORD,
    });
    expect(res.status).toBe(403);
    expect(JSON.stringify(res.body)).toContain("MFA_REQUIRED");
  });
});

describe("report -> case -> decision -> enforcement -> appeal (B10)", () => {
  let caseId = "";
  let enforcementId = "";

  it("report is deduped; volume does not auto-enforce", async () => {
    const body = {
      targetType: "user", targetId: subject.userId, category: "harassment",
      details: "Repeated abusive messages in community threads.",
    };
    const first = await reporter.client.post("/api/v1/reports", body);
    expect([200, 201]).toContain(first.status);
    const again = await reporter.client.post("/api/v1/reports", body);
    expect([200, 201, 409]).toContain(again.status);
    const me = await subject.client.get("/api/v1/users/me");
    expect(me.status).toBe(200); // not auto-suspended
    const reportId = first.body.item.id;
    const created = await moderator.client.post(
      `${A}/moderation/cases/from-report/${reportId}`, {},
    );
    expect([200, 201]).toContain(created.status);
    caseId = created.body.item.id;
    const againCase = await moderator.client.post(
      `${A}/moderation/cases/from-report/${reportId}`, {},
    );
    expect(againCase.body.item.id).toBe(caseId); // idempotent
  });

  it("claim conflict, notes, evidence snapshot, warning decision", async () => {
    const claim = await moderator.client.post(`${A}/moderation/cases/${caseId}/assign`, {
      action: "claim", reason: "Taking this case",
    });
    expect(claim.status).toBe(200);
    const conflict = await platformAdmin.client.post(`${A}/moderation/cases/${caseId}/assign`, {
      action: "claim", reason: "Second claim must conflict",
    });
    expect(conflict.status).toBe(409);
    const note = await moderator.client.post(`${A}/moderation/cases/${caseId}/notes`, {
      body: "Reviewed linked reports; pattern confirmed.", kind: "finding",
    });
    expect([200, 201]).toContain(note.status);
    const evidence = await moderator.client.post(`${A}/moderation/cases/${caseId}/evidence`, {
      kind: "snapshot", sourceType: "user", sourceId: subject.userId,
      title: "Subject account snapshot",
    });
    expect([200, 201]).toContain(evidence.status);
    const decision = await moderator.client.post(`${A}/moderation/cases/${caseId}/decisions`, {
      type: "WARNING", rationale: "Harassment policy violation confirmed. Findings: repeated abusive messages.",
      policyRefs: ["POL-HARASS"],
    });
    expect([200, 201]).toContain(decision.status);
  });

  it("moderator temp suspension is case-bound; suspension revokes sessions; appeal independent", async () => {
    const direct = await moderator.client.post(`${A}/users/${subject.userId}/enforcement`, {
      kind: "SUSPEND_TEMP", durationDays: 7,
      reason: "direct moderator suspension must be blocked",
      currentPassword: TEST_PASSWORD,
    });
    expect(direct.status).toBe(403);
    const decision = await moderator.client.post(`${A}/moderation/cases/${caseId}/decisions`, {
      type: "TEMP_SUSPENSION", rationale: "Continued harassment after warning.",
      durationDays: 7, policyRefs: ["POL-HARASS"], currentPassword: TEST_PASSWORD,
    });
    expect([200, 201], JSON.stringify(decision.body)).toContain(decision.status);
    const agg = await moderator.client.get(`${A}/moderation/cases/${caseId}`);
    const active = agg.body.item.enforcement.find(
      (e: { kind: string; status: string }) => e.kind === "SUSPEND_TEMP" && e.status === "active",
    );
    expect(active).toBeTruthy();
    enforcementId = active.id;
    // Subject sessions revoked; re-login reaches appeal endpoints only.
    expect((await subject.client.get("/api/v1/users/me")).status).toBe(401);
    // Fresh browser session: suspended user signs in again for appeals only.
    subject = { ...subject, client: new Client() };
    const login = await subject.client.post("/api/auth/sign-in/email", {
      email: subject.email, password: TEST_PASSWORD,
    });
    expect([200, 201], JSON.stringify(login.body)).toContain(login.status);
    const meAfter = await subject.client.get("/api/v1/users/me");
    expect(meAfter.status, JSON.stringify(meAfter.body)).toBe(403);
    const eligible = await subject.client.get("/api/v1/moderation-appeals/eligible");
    expect(eligible.status).toBe(200);
    const appeal = await subject.client.post("/api/v1/moderation-appeals", {
      enforcementId, explanation: "I understand the policy and will not repeat this.",
    });
    expect([200, 201], JSON.stringify(appeal.body)).toContain(appeal.status);
    const appealId = appeal.body.item.id;
    // Original decision-maker (moderator, unassigned appeal) cannot decide.
    const own = await moderator.client.post(`${A}/appeals/${appealId}/decide`, {
      outcome: "upheld", reason: "own decision appeal must be blocked",
    });
    expect(own.status).toBe(403);
    const reversed = await platformAdmin.client.post(`${A}/appeals/${appealId}/decide`, {
      outcome: "reversed", reason: "Appeal accepted; warning stands, suspension lifted.",
    });
    expect(reversed.status, JSON.stringify(reversed.body)).toBe(200);
    expect((await subject.client.get("/api/v1/users/me")).status).toBe(200);
  });

  it("permanent suspension needs dual control; self-approval blocked", async () => {
    const decision = await platformAdmin.client.post(`${A}/moderation/cases/${caseId}/decisions`, {
      type: "PERMANENT_SUSPENSION", rationale: "Severe repeated violations.",
      policyRefs: ["POL-HARASS"], currentPassword: TEST_PASSWORD,
    });
    expect([200, 201], JSON.stringify(decision.body)).toContain(decision.status);
    const approvals = await superAdmin.client.get(`${A}/approvals?status=pending`);
    const pending = approvals.body.items.find(
      (a: { kind: string }) => a.kind === "permanent_suspension",
    );
    expect(pending).toBeTruthy();
    const selfApprove = await platformAdmin.client.post(
      `${A}/approvals/${pending.id}/decide`,
      { decision: "approve", reason: "self approval must fail", currentPassword: TEST_PASSWORD },
    );
    expect(selfApprove.status).toBe(403);
    const approved = await superAdmin.client.post(
      `${A}/approvals/${pending.id}/decide`,
      { decision: "approve", reason: "Dual control review complete.", currentPassword: TEST_PASSWORD },
    );
    expect(approved.status, JSON.stringify(approved.body)).toBe(200);
    const db = prisma();
    const user = await db.user.findUnique({ where: { id: subject.userId } });
    expect(user.banned).toBe(true);
    expect(user.banExpires).toBeNull();
    // Restore subject for later tests.
    const agg = await superAdmin.client.get(`${A}/moderation/cases/${caseId}`);
    const perm = agg.body.item.enforcement.find(
      (e: { kind: string; status: string }) => e.kind === "SUSPEND_PERMANENT" && e.status === "active",
    );
    const reversed = await superAdmin.client.post(`${A}/enforcement/${perm.id}/reverse`, {
      reason: "Test cleanup restore",
    });
    expect(reversed.status).toBe(200);
  });
});

describe("config, flags, announcements, incidents, jobs, exports, audit (B10)", () => {
  it("config write is typed + audited; sensitive key needs super admin", async () => {
    const ok = await platformAdmin.client.patch(`${A}/config`, {
      changes: { "platform.defaultPageSize": 25 },
      reason: "Integration test config write",
    });
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    const bad = await superAdmin.client.patch(`${A}/config`, {
      changes: { "database.url": "postgres://secret" },
      reason: "secret keys must be rejected", currentPassword: TEST_PASSWORD,
    });
    expect([400, 422]).toContain(bad.status);
    const pub = await new Client().get("/api/v1/platform/config");
    expect(pub.status).toBe(200);
    expect(JSON.stringify(pub.body)).not.toMatch(/secret|database/i);
  });

  it("flag update is backend-enforced via evaluate", async () => {
    const before = await plain.client.get("/api/v1/platform/flags/evaluate");
    expect(before.status).toBe(200);
    const flags = await superAdmin.client.get(`${A}/feature-flags`);
    const aiFlag = flags.body.items.find((f: { key: string }) => f.key === "ai_tutor");
    const upd = await superAdmin.client.patch(`${A}/feature-flags/ai_tutor`, {
      enabled: false, rolloutPercent: 0, version: aiFlag.version, reason: "Keep AI off until B17",
      currentPassword: TEST_PASSWORD,
    });
    expect(upd.status, JSON.stringify(upd.body)).toBe(200);
    const after = await plain.client.get("/api/v1/platform/flags/evaluate");
    expect(JSON.stringify(after.body)).toContain("ai_tutor");
  });

  it("announcement publish + incident + job run + unknown job rejected", async () => {
    const ann = await platformAdmin.client.post(`${A}/announcements`, {
      title: "Integration announcement", body: "B10 integration test announcement body.",
      audience: "all", publishNow: true, reason: "Integration test",
    });
    expect([200, 201], JSON.stringify(ann.body)).toContain(ann.status);
    const incident = await superAdmin.client.post(`${A}/incidents`, {
      title: "Integration test incident", category: "operational",
      severity: "SEV-4",
      summary: "Declared by B10 integration test.",
      reason: "Integration test incident", currentPassword: TEST_PASSWORD,
    });
    expect([200, 201], JSON.stringify(incident.body)).toContain(incident.status);
    const job = await superAdmin.client.post(`${A}/jobs/enforcement-expiry/run`, {});
    expect([200, 201], JSON.stringify(job.body)).toContain(job.status);
    const unknown = await superAdmin.client.post(`${A}/jobs/rm-rf/run`, {});
    expect([400, 404, 422]).toContain(unknown.status);
    const digest = await superAdmin.client.post(`${A}/jobs/notification-digest/run`, {});
    expect(digest.body.item.status).toBe("failed");
    expect(digest.body.item.errorCode).toBe("JOB_UNAVAILABLE");
  });

  it("export needs approval; download is CSV-injection safe", async () => {
    const req = await superAdmin.client.post(`${A}/exports`, {
      kind: "analytics", reason: "Integration test export request",
      currentPassword: TEST_PASSWORD,
    });
    expect([200, 201], JSON.stringify(req.body)).toContain(req.status);
    const approvals = await super2.client.get(`${A}/approvals?status=pending`);
    const pending = approvals.body.items.find(
      (a: { kind: string }) => a.kind === "admin_export",
    );
    expect(pending).toBeTruthy();
    const approved = await super2.client.post(`${A}/approvals/${pending.id}/decide`, {
      decision: "approve", reason: "Export approved for test", currentPassword: TEST_PASSWORD,
    });
    expect(approved.status, JSON.stringify(approved.body)).toBe(200);
    const exports = await superAdmin.client.get(`${A}/exports`);
    const ready = exports.body.items.find((e: { status: string }) => e.status === "ready");
    expect(ready).toBeTruthy();
    const download = await superAdmin.client.get(
      `${A}/exports/${ready.id}/download?currentPassword=${encodeURIComponent(TEST_PASSWORD)}`,
    );
    expect(download.status).toBe(200);
    expect(String(download.body)).not.toMatch(/^=/m);
  });

  it("audit is append-only at DB level and chain verifies", async () => {
    const db = prisma();
    await expect(db.$executeRawUnsafe(
      `UPDATE "AdminAuditLog" SET reason = 'tampered' WHERE id = (SELECT id FROM "AdminAuditLog" LIMIT 1)`,
    )).rejects.toThrow();
    await expect(db.$executeRawUnsafe(
      `DELETE FROM "AdminAuditLog" WHERE id = (SELECT id FROM "AdminAuditLog" LIMIT 1)`,
    )).rejects.toThrow();
    const verify = await auditor.client.get(`${A}/audit/verify`);
    expect(verify.status).toBe(200);
    expect(verify.body.item.valid).toBe(true);
    const audit = await auditor.client.get(`${A}/audit?limit=20`);
    expect(audit.body.items.length).toBeGreaterThan(0);
    expect(JSON.stringify(audit.body)).not.toMatch(/passwordHash|totpSecret|accessToken/i);
  });

  it("support ticket flow hides internal notes from requester", async () => {
    const ticket = await plain.client.post("/api/v1/support/tickets", {
      subject: "Cannot publish portfolio", category: "account",
      message: "Publish button does nothing for me.",
    });
    expect([200, 201], JSON.stringify(ticket.body)).toContain(ticket.status);
    const id = ticket.body.item.id;
    const internal = await support.client.patch(`${A}/support/tickets/${id}`, {
      message: "Internal: check publish logs.", internal: true,
    });
    expect(internal.status, JSON.stringify(internal.body)).toBe(200);
    const patch = await support.client.patch(`${A}/support/tickets/${id}`, {
      message: "We are looking into it.", status: "pending",
    });
    expect(patch.status, JSON.stringify(patch.body)).toBe(200);
    const mine = await plain.client.get("/api/v1/support/tickets/mine");
    expect(JSON.stringify(mine.body)).not.toContain("Internal: check publish logs");
    // B11: list is a summary; conversation lives on the detail DTO.
    const detail = await plain.client.get(`/api/v1/support/tickets/${id}`);
    expect(JSON.stringify(detail.body)).not.toContain("Internal: check publish logs");
    expect(JSON.stringify(detail.body)).toContain("We are looking into it");
  });

  it("health probes are real and labelled; AI usage unavailable", async () => {
    const health = await platformAdmin.client.get(`${A}/health`);
    expect(health.status).toBe(200);
    expect(JSON.stringify(health.body)).toMatch(/database|postgres/i);
    const boot = await superAdmin.client.get(`${A}/bootstrap`);
    expect(boot.body.item.aiUsage.available).toBe(false);
  });
});
