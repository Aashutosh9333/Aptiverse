import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  Client,
  disconnectPrisma,
  prisma,
  registerUser,
} from "./helpers";

// B14 integration: real PostgreSQL + API subprocess. Institution
// lifecycle, invitation accept, tenant isolation (404 for non-members),
// escalation + final-owner protection, cohort capacity transaction,
// grade confidentiality (unreleased grades never leak to students),
// verification decision (B10 platform perm, no self-verify), research
// gate (B13 not built), cohort-private discussion exclusion from the
// public community feed/search, bulk enrollment preview/commit, and
// seeded demo institutions (global setup seeds twice).

type User = Awaited<ReturnType<typeof registerUser>>;
let owner: User, admin: User, instructor: User;
let student1: User, student2: User, outsider: User, platformAdmin: User;
let orgId = "";
let cohortId = "";
let assignmentId = "";
let submissionId = "";
let gradeId = "";
const stamp = Date.now();

async function grantPlatformRole(userId: string, roleKey: string) {
  const db = prisma();
  const role = await db.platformRole.findUnique({ where: { key: roleKey } });
  expect(role, `seeded role ${roleKey}`).toBeTruthy();
  const existing = await db.platformRoleAssignment.findFirst({
    where: { userId, roleId: role.id, revokedAt: null },
  });
  if (!existing) {
    await db.platformRoleAssignment.create({
      data: { userId, roleId: role.id, reason: "B14 integration test grant" },
    });
  }
}

async function inviteAndAccept(
  inviter: User,
  invitee: User,
  role: string,
  cohort?: string,
) {
  const invite = await inviter.client.post(
    `/api/v1/institutions/${orgId}/invitations`,
    { email: invitee.email, role, ...(cohort ? { cohortId: cohort } : {}) },
  );
  expect(invite.status, JSON.stringify(invite.body)).toBe(201);
  const token = String(invite.body.inviteLink).split("token=")[1];
  const accepted = await invitee.client.post(
    `/api/v1/institution-invitations/${token}/accept`,
    {},
  );
  expect(accepted.status, JSON.stringify(accepted.body)).toBe(200);
  return accepted.body.item;
}

beforeAll(async () => {
  [owner, admin, instructor, student1, student2, outsider, platformAdmin] =
    await Promise.all([
      registerUser("b14-owner"),
      registerUser("b14-admin"),
      registerUser("b14-instructor"),
      registerUser("b14-student1"),
      registerUser("b14-student2"),
      registerUser("b14-outsider"),
      registerUser("b14-platform"),
    ]);
  await grantPlatformRole(platformAdmin.userId, "PLATFORM_ADMIN");
}, 180_000);

afterAll(async () => {
  await disconnectPrisma();
});

describe("seeded demo institutions", () => {
  it("two isDemo institutions, cohorts and grades exist after double seed", async () => {
    const db = prisma();
    const orgs = await db.organization.findMany({
      where: { slug: { in: ["seed-northbridge-institute", "seed-skillspring-training"] } },
      select: { id: true, isDemo: true, capabilities: true },
    });
    expect(orgs).toHaveLength(2);
    expect(orgs.every((o: { isDemo: boolean }) => o.isDemo)).toBe(true);
    const cohort = await db.cohort.findUnique({
      where: { id: "seed-b14-cohort-cse-2026-a" },
      select: { status: true, capacity: true },
    });
    expect(cohort?.status).toBe("ACTIVE");
    const released = await db.academicGrade.count({
      where: { id: { startsWith: "seed-b14-grade-" }, status: "RELEASED" },
    });
    expect(released).toBe(2);
    const profiles = await db.institutionProfile.findMany({
      where: { id: { startsWith: "seed-b14-profile-" } },
      select: { verificationStatus: true },
    });
    // Fictional institutions never claim VERIFIED.
    expect(
      profiles.every(
        (p: { verificationStatus: string }) =>
          p.verificationStatus !== "VERIFIED",
      ),
    ).toBe(true);
  });
});

describe("institution lifecycle + invitations", () => {
  it("owner creates institution atomically and is INSTITUTION_OWNER", async () => {
    const created = await owner.client.post("/api/v1/institutions", {
      name: `Integration Institute ${stamp}`,
      institutionType: "COLLEGE",
      capabilities: ["EDUCATIONAL_INSTITUTION"],
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    orgId = created.body.item.id;
    expect(created.body.item.myRole).toBe("INSTITUTION_OWNER");
    expect(created.body.item.verificationStatus).toBe("UNVERIFIED");
    const mine = await owner.client.get("/api/v1/users/me/institutions");
    expect(mine.body.items.some((i: { id: string }) => i.id === orgId)).toBe(true);
  });

  it("admin/instructor/students join via recipient-bound invitations", async () => {
    const adminItem = await inviteAndAccept(owner, admin, "INSTITUTION_ADMIN");
    expect(adminItem.role).toBe("INSTITUTION_ADMIN");
    await inviteAndAccept(owner, instructor, "INSTRUCTOR");
    await inviteAndAccept(owner, student1, "STUDENT");
    await inviteAndAccept(owner, student2, "STUDENT");
    const members = await owner.client.get(
      `/api/v1/institutions/${orgId}/members?limit=50`,
    );
    expect(members.status).toBe(200);
    expect(members.body.items.length).toBeGreaterThanOrEqual(5);
    const roles = members.body.items.map((m: { role: string }) => m.role);
    expect(roles).toContain("INSTITUTION_OWNER");
    expect(roles).toContain("STUDENT");
  });

  it("invitation token is single-use and recipient-bound", async () => {
    const invite = await owner.client.post(
      `/api/v1/institutions/${orgId}/invitations`,
      { email: outsider.email, role: "OBSERVER" },
    );
    expect(invite.status).toBe(201);
    const token = String(invite.body.inviteLink).split("token=")[1];
    const wrong = await student1.client.post(
      `/api/v1/institution-invitations/${token}/accept`,
      {},
    );
    expect(wrong.status).toBe(403);
    expect(wrong.body.error).toBe("INVITATION_RECIPIENT_MISMATCH");
    const accepted = await outsider.client.post(
      `/api/v1/institution-invitations/${token}/accept`,
      {},
    );
    expect(accepted.status).toBe(200);
    const again = await outsider.client.post(
      `/api/v1/institution-invitations/${token}/accept`,
      {},
    );
    expect(again.status).toBe(409);
  });
});

describe("tenant isolation + escalation + final owner", () => {
  it("non-member of another institution gets 404, not data", async () => {
    const other = await platformAdmin.client.post("/api/v1/institutions", {
      name: `Other Institute ${stamp}`,
    });
    expect(other.status).toBe(201);
    const otherOrgId = other.body.item.id;
    const read = await owner.client.get(`/api/v1/institutions/${otherOrgId}`);
    expect(read.status).toBe(404);
    const members = await owner.client.get(
      `/api/v1/institutions/${otherOrgId}/members`,
    );
    expect(members.status).toBe(404);
  });

  it("admin cannot grant owner or modify the owner", async () => {
    const invite = await admin.client.post(
      `/api/v1/institutions/${orgId}/invitations`,
      { email: `escalate-${stamp}@example.com`, role: "INSTITUTION_OWNER" },
    );
    expect(invite.status).toBe(403);
    const members = await owner.client.get(
      `/api/v1/institutions/${orgId}/members?limit=50`,
    );
    const ownerMember = members.body.items.find(
      (m: { role: string }) => m.role === "INSTITUTION_OWNER",
    );
    const patch = await admin.client.patch(
      `/api/v1/institutions/${orgId}/members/${ownerMember.id}`,
      { role: "STUDENT" },
    );
    expect(patch.status).toBe(403);
  });

  it("final owner cannot be demoted or removed", async () => {
    const members = await owner.client.get(
      `/api/v1/institutions/${orgId}/members?limit=50`,
    );
    const ownerMember = members.body.items.find(
      (m: { role: string }) => m.role === "INSTITUTION_OWNER",
    );
    const demote = await owner.client.patch(
      `/api/v1/institutions/${orgId}/members/${ownerMember.id}`,
      { role: "STUDENT" },
    );
    expect(demote.status).toBe(409);
    expect(demote.body.error).toBe("FINAL_OWNER");
    const remove = await owner.client.delete(
      `/api/v1/institutions/${orgId}/members/${ownerMember.id}`,
    );
    expect(remove.status).toBe(409);
  });
});

describe("cohorts, roster capacity, assignments, grades", () => {
  it("creates department/program/term/cohort and enforces capacity", async () => {
    const dept = await owner.client.post(
      `/api/v1/institutions/${orgId}/departments`,
      { name: "Computer Science", code: "CSE" },
    );
    expect(dept.status, JSON.stringify(dept.body)).toBe(201);
    const cohort = await owner.client.post(
      `/api/v1/institutions/${orgId}/cohorts`,
      {
        name: "Integration Cohort", code: `INT-${stamp}`,
        departmentId: dept.body.item.id, capacity: 1,
        status: "ACTIVE",
      },
    );
    expect(cohort.status, JSON.stringify(cohort.body)).toBe(201);
    cohortId = cohort.body.item.id;

    const addInstructor = await owner.client.post(
      `/api/v1/cohorts/${cohortId}/members`,
      { userId: instructor.userId, role: "INSTRUCTOR" },
    );
    expect(addInstructor.status).toBe(201);
    const addStudent1 = await owner.client.post(
      `/api/v1/cohorts/${cohortId}/members`,
      { userId: student1.userId, role: "STUDENT" },
    );
    expect(addStudent1.status).toBe(201);
    const addStudent2 = await owner.client.post(
      `/api/v1/cohorts/${cohortId}/members`,
      { userId: student2.userId, role: "STUDENT" },
    );
    expect(addStudent2.status).toBe(409);
    expect(addStudent2.body.error).toBe("COHORT_FULL");
  });

  it("student of another cohort cannot read this cohort roster/gradebook", async () => {
    const roster = await student2.client.get(`/api/v1/cohorts/${cohortId}/members`);
    expect(roster.status).toBe(403);
    const book = await student2.client.get(`/api/v1/cohorts/${cohortId}/gradebook`);
    expect(book.status).toBe(403);
  });

  it("assignment publish, submission, unreleased grade stays hidden, release reveals", async () => {
    const created = await instructor.client.post(
      `/api/v1/cohorts/${cohortId}/assignments`,
      {
        title: "Integration Assignment", maxPoints: 100,
        dueAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      },
    );
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    assignmentId = created.body.item.id;
    // Draft is invisible to students.
    const draftRead = await student1.client.get(
      `/api/v1/academic-assignments/${assignmentId}`,
    );
    expect(draftRead.status).toBe(404);
    const published = await instructor.client.post(
      `/api/v1/academic-assignments/${assignmentId}/publish`,
      {},
    );
    expect(published.status).toBe(200);

    const submitted = await student1.client.post(
      `/api/v1/academic-assignments/${assignmentId}/submissions`,
      { content: { text: "My integration submission." } },
    );
    expect(submitted.status, JSON.stringify(submitted.body)).toBe(201);
    submissionId = submitted.body.item.id;

    // Other student cannot read the submission.
    const snooping = await student2.client.get(
      `/api/v1/academic-submissions/${submissionId}`,
    );
    expect(snooping.status).toBe(404);

    const graded = await instructor.client.put(
      `/api/v1/academic-submissions/${submissionId}/grade`,
      { pointsAwarded: 88, feedback: "Good work." },
    );
    expect(graded.status, JSON.stringify(graded.body)).toBe(200);
    gradeId = graded.body.item.id;
    expect(graded.body.item.status).toBe("GRADED");

    // Unreleased: student sees status only, no points/feedback.
    const studentBook = await student1.client.get(
      `/api/v1/cohorts/${cohortId}/gradebook`,
    );
    expect(studentBook.status).toBe(200);
    const cell = studentBook.body.students[0].cells.find(
      (c: { assignmentId: string }) => c.assignmentId === assignmentId,
    );
    expect(cell.pointsAwarded).toBeNull();
    const studentDetail = await student1.client.get(
      `/api/v1/academic-assignments/${assignmentId}`,
    );
    expect(studentDetail.body.item.myGrade.pointsAwarded).toBeNull();
    expect(studentDetail.body.item.myGrade.feedback).toBe("");

    const released = await instructor.client.post(
      `/api/v1/academic-grades/${gradeId}/release`,
      {},
    );
    expect(released.status).toBe(200);
    const afterRelease = await student1.client.get(
      `/api/v1/academic-assignments/${assignmentId}`,
    );
    expect(afterRelease.body.item.myGrade.pointsAwarded).toBe(88);
    expect(afterRelease.body.item.myGrade.feedback).toBe("Good work.");

    const history = await instructor.client.get(
      `/api/v1/academic-grades/${gradeId}/history`,
    );
    expect(history.status).toBe(200);
    expect(history.body.item.revisions.length).toBeGreaterThanOrEqual(2);
  });

  it("attendance bulk write + student own summary", async () => {
    const session = await instructor.client.post(
      `/api/v1/cohorts/${cohortId}/attendance/sessions`,
      {
        title: "Integration Lecture",
        startsAt: new Date(Date.now() - 3600_000).toISOString(),
        endsAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    );
    expect(session.status, JSON.stringify(session.body)).toBe(201);
    const records = await instructor.client.put(
      `/api/v1/attendance-sessions/${session.body.item.id}/records`,
      {
        records: [{ studentId: student1.userId, status: "PRESENT" }],
        closeSession: true,
      },
    );
    expect(records.status).toBe(200);
    const mine = await student1.client.get(
      `/api/v1/cohorts/${cohortId}/students/${student1.userId}/attendance`,
    );
    expect(mine.status).toBe(200);
    expect(mine.body.item.summary.percent).toBe(100);
    const other = await student1.client.get(
      `/api/v1/cohorts/${cohortId}/students/${student2.userId}/attendance`,
    );
    expect(other.status).toBe(403);
  });
});

describe("verification, research wiring, discussions, bulk", () => {
  it("verification needs platform permission and blocks self-verify", async () => {
    const requested = await owner.client.post(
      `/api/v1/institutions/${orgId}/verification-request`,
      { note: "Integration verification request." },
    );
    expect(requested.status, JSON.stringify(requested.body)).toBe(201);
    // Institution owner has no platform permission.
    const ownerDecision = await owner.client.post(
      `/api/v1/admin/institutions/${orgId}/verification-decision`,
      { decision: "VERIFIED" },
    );
    expect(ownerDecision.status).toBe(403);
    const decision = await platformAdmin.client.post(
      `/api/v1/admin/institutions/${orgId}/verification-decision`,
      { decision: "VERIFIED", reason: "Integration check." },
    );
    expect(decision.status, JSON.stringify(decision.body)).toBe(200);
    expect(decision.body.item.verificationStatus).toBe("VERIFIED");

    // Self-verify: platform admin owns their other institution.
    const mine = await platformAdmin.client.get("/api/v1/users/me/institutions");
    const ownOrg = mine.body.items[0];
    const ownRequest = await platformAdmin.client.post(
      `/api/v1/institutions/${ownOrg.id}/verification-request`,
      {},
    );
    expect(ownRequest.status).toBe(201);
    const selfDecision = await platformAdmin.client.post(
      `/api/v1/admin/institutions/${ownOrg.id}/verification-decision`,
      { decision: "VERIFIED" },
    );
    expect(selfDecision.status).toBe(403);
    expect(selfDecision.body.error).toBe("SELF_VERIFICATION");
  });

  it("research is wired to B13 collections (no longer gated)", async () => {
    const research = await owner.client.get(
      `/api/v1/institutions/${orgId}/research`,
    );
    expect(research.status).toBe(200);
    expect(research.body.item.available).toBe(true);
    expect(Array.isArray(research.body.item.collections)).toBe(true);
  });

  it("cohort discussion is excluded from public feed/search", async () => {
    const title = `CohortSecretTopic ${stamp}`;
    const created = await instructor.client.post(
      `/api/v1/cohorts/${cohortId}/discussions`,
      { title, body: "Private cohort discussion body." },
    );
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const slug = created.body.item.slug;

    const guest = new Client();
    const feed = await guest.get("/api/v1/community/feed?tab=latest&limit=50");
    expect(feed.status).toBe(200);
    expect(
      feed.body.threads.some((t: { slug: string }) => t.slug === slug),
    ).toBe(false);
    const search = await guest.get(
      `/api/v1/community/search?q=${encodeURIComponent("CohortSecretTopic")}`,
    );
    expect(search.status).toBe(200);
    expect(
      search.body.results.some((t: { slug: string }) => t.slug === slug),
    ).toBe(false);
    const directGuest = await guest.get(`/api/v1/community/threads/${slug}`);
    expect(directGuest.status).toBe(404);
    const directOutsider = await student2.client.get(
      `/api/v1/community/threads/${slug}`,
    );
    expect(directOutsider.status).toBe(404);
    const directMember = await student1.client.get(
      `/api/v1/community/threads/${slug}`,
    );
    expect(directMember.status).toBe(200);

    const list = await student1.client.get(
      `/api/v1/cohorts/${cohortId}/discussions`,
    );
    expect(list.status).toBe(200);
    expect(
      list.body.items.some((t: { slug: string }) => t.slug === slug),
    ).toBe(true);
  });

  it("bulk enrollment preview reports per-row errors, commit invites only", async () => {
    const csv = [
      "email,name,role,cohortCode",
      `bulk1-${stamp}@example.com,Bulk One,STUDENT,`,
      "not-an-email,Bad,STUDENT,",
      `bulk1-${stamp}@example.com,Dupe,STUDENT,`,
      `bulk2-${stamp}@example.com,Bulk Two,WIZARD,`,
    ].join("\n");
    const preview = await owner.client.post(
      `/api/v1/institutions/${orgId}/bulk-enrollment/preview`,
      { csv },
    );
    expect(preview.status, JSON.stringify(preview.body)).toBe(200);
    expect(preview.body.item.validCount).toBe(1);
    expect(preview.body.item.errorCount).toBe(3);
    const commit = await owner.client.post(
      `/api/v1/institutions/${orgId}/bulk-enrollment/commit`,
      { csv },
    );
    expect(commit.status).toBe(201);
    expect(commit.body.item.createdCount).toBe(1);
    // No account was created for the invited email.
    const db = prisma();
    const user = await db.user.findUnique({
      where: { email: `bulk1-${stamp}@example.com` },
      select: { id: true },
    });
    expect(user).toBeNull();
  });

  it("overview/analytics/reports/settings/audit/roles respond with real data", async () => {
    const overview = await owner.client.get(
      `/api/v1/institutions/${orgId}/overview`,
    );
    expect(overview.status).toBe(200);
    expect(overview.body.item.counts.cohorts).toBeGreaterThanOrEqual(1);
    const analytics = await owner.client.get(
      `/api/v1/cohorts/${cohortId}/analytics`,
    );
    expect(analytics.status).toBe(200);
    expect(analytics.body.item.averageGradePercent).toBe(88);
    const report = await owner.client.get(
      `/api/v1/institutions/${orgId}/reports/roster?format=csv`,
    );
    expect(report.status).toBe(200);
    expect(String(report.body)).toContain("cohort_code");
    const settings = await owner.client.patch(
      `/api/v1/institutions/${orgId}/settings`,
      { missingGradePolicy: "zero" },
    );
    expect(settings.status).toBe(200);
    expect(settings.body.item.settings.missingGradePolicy).toBe("zero");
    const audit = await owner.client.get(
      `/api/v1/institutions/${orgId}/audit?limit=5`,
    );
    expect(audit.status).toBe(200);
    expect(audit.body.items.length).toBeGreaterThan(0);
    const roles = await owner.client.get(`/api/v1/institutions/${orgId}/roles`);
    expect(roles.status).toBe(200);
    expect(roles.body.item.roles).toHaveLength(11);
  });
});
