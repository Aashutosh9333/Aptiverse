import { afterAll, describe, expect, it } from "vitest";
import { Client, disconnectPrisma, prisma, registerUser } from "./helpers";

// B06 integration: real PostgreSQL + API subprocess. Covers tenant
// isolation, permission matrix enforcement, invitations, pipeline,
// documents, evaluations/notes, interviews/feedback, offers/hiring,
// bulk/export, analytics/audit, concurrency and removed-member revocation.

const suffix = `${Date.now()}`;
type User = Awaited<ReturnType<typeof registerUser>>;
let owner: User, admin: User, recruiter: User, manager: User;
let interviewer: User, viewer: User, candidate: User, candidate2: User;
let outsider: User, invitee: User;
let orgId = "", jobId = "", appId = "", app2Id = "", docId = "";
let interviewId = "", offerId = "";
const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

async function applyAs(user: User, name: string) {
  const detail = await user.client.get(`/api/v1/jobs/${jobId}`);
  const answers = (detail.body.item.screeningQuestions ?? []).map(
    (q: { id: string; type: string }) => ({
      questionId: q.id, value: q.type === "yes_no" ? true : "answer",
    }),
  );
  const res = await user.client.post(`/api/v1/jobs/${jobId}/applications`, {
    answers,
    fullName: name, email: user.email, location: "Pune",
    coverLetter: "I build production React and Node apps.",
    includePortfolio: false, consentShare: true,
    documentIds: user === candidate ? [docId] : [],
    idempotencyKey: `b06-apply-${user.userId}-${suffix}`,
  });
  expect(res.status).toBe(201);
  return res.body.item.id as string;
}

describe("B06 org, RBAC, invitations", () => {
  it("creates org + all six roles; matrix enforced, no escalation", async () => {
    [owner, admin, recruiter, manager, interviewer, viewer, candidate, candidate2, outsider, invitee] =
      await Promise.all([
        registerUser("b06-owner"), registerUser("b06-admin"),
        registerUser("b06-recruiter"), registerUser("b06-manager"),
        registerUser("b06-interviewer"), registerUser("b06-viewer"),
        registerUser("b06-candidate"), registerUser("b06-candidate2"),
        registerUser("b06-outsider"), registerUser("b06-invitee"),
      ]);
    const org = await owner.client.post("/api/v1/organizations", {
      name: `B06 Hiring Labs ${suffix}`, industry: "Software",
    });
    expect(org.status).toBe(201);
    orgId = org.body.item.id;
    for (const [user, role] of [
      [admin, "admin"], [recruiter, "recruiter"],
      [manager, "hiring_manager"], [interviewer, "interviewer"],
      [viewer, "viewer"],
    ] as const) {
      const res = await owner.client.post(`/api/v1/organizations/${orgId}/members`, {
        userId: user.userId, role,
      });
      expect(res.status, role).toBe(201);
    }
    const perms = await manager.client.get(`/api/v1/organizations/${orgId}/permissions`);
    expect(perms.body.item.role).toBe("hiring_manager");
    const grant = (p: string) => perms.body.item.permissions.find((x: { permission: string }) => x.permission === p)?.grant;
    expect(grant("jobs.create")).toBe("no");
    expect(grant("offers.approve")).toBe("yes");
    expect(grant("offers.create")).toBe("limited");
    // Admin cannot grant owner/admin or modify owner.
    expect((await admin.client.post(`/api/v1/organizations/${orgId}/members`, {
      userId: outsider.userId, role: "admin",
    })).status).toBe(403);
    const members = await owner.client.get(`/api/v1/organizations/${orgId}/members`);
    const ownerMember = members.body.items.find((m: { userId: string }) => m.userId === owner.userId);
    expect((await admin.client.patch(
      `/api/v1/organizations/${orgId}/members/${ownerMember.id}`, { role: "viewer" },
    )).status).toBe(403);
    // Last owner protected; transfer is owner-only.
    expect((await owner.client.patch(
      `/api/v1/organizations/${orgId}/members/${ownerMember.id}`, { role: "admin" },
    )).status).toBe(409);
    expect((await admin.client.post(`/api/v1/organizations/${orgId}/transfer-ownership`, {
      memberId: ownerMember.id,
    })).status).toBe(403);
    // Outsider learns nothing (404), viewer cannot manage org/members.
    expect((await outsider.client.get(`/api/v1/organizations/${orgId}`)).status).toBe(404);
    expect((await viewer.client.patch(`/api/v1/organizations/${orgId}`, { name: "Hacked" })).status).toBe(403);
    expect((await recruiter.client.post(`/api/v1/organizations/${orgId}/invitations`, {
      email: "x@example.com", role: "viewer",
    })).status).toBe(403);
  });

  it("invitations: recipient-bound, single-use, resend revokes, expiry, revoke", async () => {
    const created = await admin.client.post(`/api/v1/organizations/${orgId}/invitations`, {
      email: invitee.email, role: "interviewer",
    });
    expect(created.status).toBe(201);
    expect(created.body.deliveryNote).toContain("not configured");
    const token1 = created.body.inviteLink.split("invite=")[1];
    // Wrong recipient cannot accept.
    expect((await outsider.client.post("/api/v1/invitations/accept", { token: token1 })).status).toBe(403);
    // Resend revokes the first token.
    const resent = await admin.client.post(`/api/v1/organizations/${orgId}/invitations`, {
      email: invitee.email, role: "viewer",
    });
    expect(resent.status).toBe(201);
    const token2 = resent.body.inviteLink.split("invite=")[1];
    expect((await invitee.client.post("/api/v1/invitations/accept", { token: token1 })).status).toBe(409);
    const accepted = await invitee.client.post("/api/v1/invitations/accept", { token: token2 });
    expect(accepted.status).toBe(200);
    expect(accepted.body.item.role).toBe("viewer");
    // Single-use.
    expect((await invitee.client.post("/api/v1/invitations/accept", { token: token2 })).status).toBe(409);
    // Token hash only in DB.
    const row = await prisma().organizationInvitation.findFirst({
      where: { organizationId: orgId, normalizedEmail: invitee.email.toLowerCase() },
      orderBy: { createdAt: "desc" },
    });
    expect(row.tokenHash).not.toContain(token2);
    expect(row.tokenHash).toHaveLength(64);
    // Expired invitation.
    const exp = await admin.client.post(`/api/v1/organizations/${orgId}/invitations`, {
      email: outsider.email, role: "viewer",
    });
    const expToken = exp.body.inviteLink.split("invite=")[1];
    await prisma().organizationInvitation.update({
      where: { id: exp.body.item.id }, data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect((await outsider.client.post("/api/v1/invitations/accept", { token: expToken })).status).toBe(409);
    // Revoked invitation.
    const rev = await admin.client.post(`/api/v1/organizations/${orgId}/invitations`, {
      email: outsider.email, role: "viewer",
    });
    expect((await admin.client.delete(
      `/api/v1/organizations/${orgId}/invitations/${rev.body.item.id}`,
    )).status).toBe(204);
    const revToken = rev.body.inviteLink.split("invite=")[1];
    expect((await outsider.client.post("/api/v1/invitations/accept", { token: revToken })).status).toBe(409);
  });

  it("job management: create/publish split, sensitive screening, duplicate, preview, revisions", async () => {
    expect((await manager.client.post(`/api/v1/organizations/${orgId}/jobs`, {
      title: "Manager Job",
    })).status).toBe(403);
    const created = await recruiter.client.post(`/api/v1/organizations/${orgId}/jobs`, {
      title: `Full-Stack Developer ${suffix}`, department: "Engineering",
      description: "Build React and Node products.",
      responsibilities: ["Ship features"], requirements: ["JavaScript"],
      benefits: ["Health cover"], location: "Pune, India",
      salaryMin: 800000, salaryMax: 1200000, positions: 1,
      deadlineAt: future(30), requiredSkills: ["JavaScript", "React"],
    });
    expect(created.status).toBe(201);
    jobId = created.body.item.id;
    const sensitive = await recruiter.client.post(`/api/v1/jobs/${jobId}/screening-questions`, {
      prompt: "What is your age and marital status?", type: "short_text", position: 0,
    });
    expect(sensitive.status).toBe(422);
    const ok = await recruiter.client.post(`/api/v1/jobs/${jobId}/screening-questions`, {
      prompt: "Are you authorized to work in India?", type: "yes_no", position: 0,
    });
    expect(ok.status).toBe(201);
    expect((await manager.client.post(`/api/v1/jobs/${jobId}/publication`, { action: "publish" })).status).toBe(403);
    expect((await recruiter.client.post(`/api/v1/jobs/${jobId}/publication`, { action: "publish" })).status).toBe(200);
    const preview = await viewer.client.get(`/api/v1/jobs/${jobId}/preview`);
    // Viewer is not on the hiring team yet: preview denied.
    expect(preview.status).toBe(403);
    const dup = await recruiter.client.post(`/api/v1/jobs/${jobId}/duplicate`, {});
    expect(dup.status).toBe(201);
    expect(dup.body.item.status).toBe("DRAFT");
    const dupPipeline = await recruiter.client.get(
      `/api/v1/organizations/${orgId}/jobs/${dup.body.item.id}/pipeline`,
    );
    expect(dupPipeline.body.item.columns.every((c: { total: number }) => c.total === 0)).toBe(true);
    const revisions = await recruiter.client.get(`/api/v1/jobs/${jobId}/revisions`);
    expect(revisions.body.items.length).toBeGreaterThan(0);
  });
});

describe("B06 pipeline, candidates, documents", () => {
  it("candidates apply; pipeline counts; isolation across orgs", async () => {
    const upload = await fetch("http://127.0.0.1:4021/api/v1/me/documents/resume", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000", Cookie: candidate.client.cookieHeader(),
        "Content-Type": "application/pdf", "x-file-name": "resume.pdf",
      },
      body: "%PDF-1.4\n%B06 resume\n",
    });
    expect(upload.status).toBe(201);
    docId = (await upload.json()).item.id;
    appId = await applyAs(candidate, "B06 Candidate One");
    app2Id = await applyAs(candidate2, "B06 Candidate Two");
    const pipeline = await recruiter.client.get(`/api/v1/organizations/${orgId}/jobs/${jobId}/pipeline`);
    expect(pipeline.status).toBe(200);
    const applied = pipeline.body.item.columns.find((c: { stage: { key: string } }) => c.stage.key === "applied");
    expect(applied.total).toBe(2);
    expect(applied.candidates).toHaveLength(2);
    // Cross-org isolation: outsider org cannot read this pipeline/candidate.
    const org2 = await outsider.client.post("/api/v1/organizations", { name: `Other ${suffix}` });
    const org2Id = org2.body.item.id;
    expect((await outsider.client.get(`/api/v1/organizations/${org2Id}/jobs/${jobId}/pipeline`)).status).toBe(404);
    expect((await outsider.client.get(`/api/v1/organizations/${orgId}/applications/${appId}`)).status).toBe(404);
    // Manager/interviewer/viewer not on team yet: no candidate access.
    expect((await manager.client.get(`/api/v1/organizations/${orgId}/applications/${appId}`)).status).toBe(403);
    expect((await viewer.client.get(`/api/v1/organizations/${orgId}/jobs/${jobId}/candidates`)).status).toBe(403);
    // Search/filter/sort/pagination.
    const search = await recruiter.client.get(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates?q=${encodeURIComponent("Candidate One")}`,
    );
    expect(search.body.items).toHaveLength(1);
    expect(search.body.meta.total).toBe(1);
  });

  it("hiring team scope: manager/interviewer/viewer limited precisely", async () => {
    for (const [user, teamRole, canViewDocuments] of [
      [manager, "hiring_manager", true],
      [interviewer, "interviewer", false],
      [viewer, "viewer", false],
    ] as const) {
      const res = await recruiter.client.post(`/api/v1/organizations/${orgId}/jobs/${jobId}/team`, {
        userId: user.userId, teamRole, canViewDocuments,
      });
      // Recruiter limited team.manage: cannot assign hiring_manager role.
      if (teamRole === "hiring_manager") expect(res.status).toBe(403);
      else expect(res.status).toBe(201);
    }
    const mgr = await owner.client.post(`/api/v1/organizations/${orgId}/jobs/${jobId}/team`, {
      userId: manager.userId, teamRole: "hiring_manager", canViewDocuments: true,
    });
    expect(mgr.status).toBe(201);
    const team = await owner.client.get(`/api/v1/organizations/${orgId}/jobs/${jobId}/team`);
    expect(team.body.items.length).toBeGreaterThanOrEqual(3);
    expect(team.body.items[0].workload).toBeTruthy();
    // Viewer detail is summary-only, no email/documents/notes.
    const viewerDetail = await viewer.client.get(`/api/v1/organizations/${orgId}/applications/${appId}`);
    expect(viewerDetail.status).toBe(200);
    expect(viewerDetail.body.item.limited).toBe(true);
    expect(viewerDetail.body.item.email).toBeNull();
    expect(viewerDetail.body.item.documents).toBeUndefined();
    // Interviewer can review but cannot move/schedule/download resume.
    const intDetail = await interviewer.client.get(`/api/v1/organizations/${orgId}/applications/${appId}`);
    expect(intDetail.status).toBe(200);
    expect(intDetail.body.item.canViewDocuments).toBe(false);
    expect((await interviewer.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/move`, { toStageKey: "screening" },
    )).status).toBe(403);
    expect((await interviewer.client.post(`/api/v1/me/documents/${docId}/download-link`, {})).status).toBe(404);
    expect((await viewer.client.post(`/api/v1/me/documents/${docId}/download-link`, {})).status).toBe(404);
    // Manager (team) + recruiter can download; audit row written.
    const link = await manager.client.post(`/api/v1/me/documents/${docId}/download-link`, {});
    expect(link.status).toBe(200);
    const download = await fetch(`http://127.0.0.1:4021${link.body.item.url}`);
    expect(download.status).toBe(200);
    expect(download.headers.get("content-disposition")).toContain("attachment");
    const preview = await fetch(`http://127.0.0.1:4021${link.body.item.url}&preview=1`);
    expect(preview.headers.get("content-disposition")).toContain("inline");
    const auditRows = await prisma().recruitmentAuditLog.findMany({
      where: { organizationId: orgId, action: "candidate.document_access" },
    });
    expect(auditRows.length).toBeGreaterThan(0);
  });

  it("stage moves, concurrency, candidate sync, notes/tags privacy", async () => {
    const moved = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/move`,
      { toStageKey: "screening", candidateNote: "We are reviewing your application.", internalNote: "SECRET note" },
    );
    expect(moved.status).toBe(200);
    expect(moved.body.item.status).toBe("UNDER_REVIEW");
    const timeline = await candidate.client.get(`/api/v1/me/applications/${appId}/timeline`);
    expect(JSON.stringify(timeline.body)).not.toContain("SECRET note");
    // Stale version conflicts.
    const stale = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/move`,
      { toStageKey: "shortlisted", version: 1 },
    );
    expect(stale.status).toBe(409);
    const shortlist = await manager.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/decision`, { action: "shortlist" },
    );
    expect(shortlist.status).toBe(200);
    expect(shortlist.body.item.status).toBe("SHORTLISTED");
    // Offer/hired stages gated without records.
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/move`, { toStageKey: "offer" },
    )).status).toBe(409);
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/move`, { toStageKey: "hired" },
    )).status).toBe(409);
    // Notes: team vs private; candidate never sees them.
    const teamNote = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/notes`,
      { body: "Strong portfolio", visibility: "team" },
    );
    expect(teamNote.status).toBe(201);
    const privateNote = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/notes`,
      { body: "Private thought", visibility: "private" },
    );
    const managerNotes = await manager.client.get(
      `/api/v1/organizations/${orgId}/applications/${appId}/notes`,
    );
    expect(JSON.stringify(managerNotes.body)).toContain("Strong portfolio");
    expect(JSON.stringify(managerNotes.body)).not.toContain("Private thought");
    expect((await manager.client.patch(
      `/api/v1/organizations/${orgId}/notes/${teamNote.body.item.id}`, { body: "edited by other" },
    )).status).toBe(403);
    void privateNote;
    // Tags: protected tag rejected, normal tag works.
    expect((await recruiter.client.post(`/api/v1/organizations/${orgId}/tags`, {
      name: "young candidate",
    })).status).toBe(201); // "young" alone is not in the protected list
    expect((await recruiter.client.post(`/api/v1/organizations/${orgId}/tags`, {
      name: "age 25",
    })).status).toBe(422);
    const tag = await recruiter.client.post(`/api/v1/organizations/${orgId}/tags`, { name: "React strong" });
    expect([201, 409]).toContain(tag.status);
    const tags = await recruiter.client.get(`/api/v1/organizations/${orgId}/tags`);
    const tagId = tags.body.items.find((t: { name: string }) => t.name === "React strong").id;
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/tags`, { tagId },
    )).status).toBe(201);
    const filtered = await recruiter.client.get(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates?tagId=${tagId}`,
    );
    expect(filtered.body.items.map((c: { id: string }) => c.id)).toContain(appId);
  });

  it("evaluations: draft private, submitted immutable, no auto-decision", async () => {
    const criteria = await recruiter.client.get(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/evaluation-criteria`,
    );
    expect(criteria.body.items.length).toBeGreaterThanOrEqual(5);
    const draft = await interviewer.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/evaluations`,
      {
        recommendation: "yes", summary: "Good fundamentals",
        results: criteria.body.items.slice(0, 2).map((c: { id: string; name: string }) => ({
          criterionId: c.id, criterionName: c.name, score: 4, maxScore: 5,
        })),
      },
    );
    expect(draft.status).toBe(201);
    const evalId = draft.body.item.id;
    // Draft invisible to manager.
    const managerView = await manager.client.get(
      `/api/v1/organizations/${orgId}/applications/${appId}/evaluations`,
    );
    expect(managerView.body.items.filter((e: { id: string }) => e.id === evalId)).toHaveLength(0);
    const submitted = await interviewer.client.post(
      `/api/v1/organizations/${orgId}/evaluations/${evalId}/submit`, {},
    );
    expect(submitted.status).toBe(200);
    expect((await interviewer.client.patch(
      `/api/v1/organizations/${orgId}/evaluations/${evalId}`, { summary: "changed" },
    )).status).toBe(409);
    const after = await manager.client.get(
      `/api/v1/organizations/${orgId}/applications/${appId}/evaluations`,
    );
    expect(after.body.items.filter((e: { id: string }) => e.id === evalId)).toHaveLength(1);
    // Evaluation never moved the candidate.
    const detail = await recruiter.client.get(`/api/v1/organizations/${orgId}/applications/${appId}`);
    expect(detail.body.item.status).toBe("SHORTLISTED");
    expect(detail.body.item.snapshot).toBeTruthy();
    // Private note is author-only: manager detail must not contain it.
    const managerDetail = await manager.client.get(`/api/v1/organizations/${orgId}/applications/${appId}`);
    expect(JSON.stringify(managerDetail.body)).not.toContain("Private thought");
  });
});

describe("B06 interviews, offers, hiring", () => {
  it("interview schedule/conflict/feedback/candidate sync", async () => {
    expect((await interviewer.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/interviews`,
      { scheduledAt: future(3), kind: "technical" },
    )).status).toBe(403);
    const created = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/interviews`,
      {
        title: "Technical interview", kind: "technical",
        scheduledAt: future(3), timezone: "Asia/Kolkata", durationMinutes: 60,
        type: "video", meetingUrl: "https://example.com/meet-b06",
        instructions: "Bring a laptop.", participantIds: [interviewer.userId],
      },
    );
    expect(created.status).toBe(201);
    interviewId = created.body.item.id;
    const mine = await candidate.client.get("/api/v1/me/interviews");
    expect(mine.body.items.some((i: { id: string }) => i.id === interviewId)).toBe(true);
    expect(mine.body.items[0].instructions).toContain("laptop");
    const detail = await candidate.client.get(`/api/v1/me/applications/${appId}`);
    expect(detail.body.item.status).toBe("INTERVIEW_SCHEDULED");
    // Overlapping interview for same participant conflicts.
    const conflict = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${app2Id}/interviews`,
      {
        kind: "technical", scheduledAt: future(3), durationMinutes: 60,
        participantIds: [interviewer.userId],
      },
    );
    // app2 is still in Applied: shortlist gate fires first (409 either way).
    expect(conflict.status).toBe(409);
    await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${app2Id}/decision`, { action: "shortlist" },
    );
    const conflict2 = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${app2Id}/interviews`,
      {
        kind: "technical", scheduledAt: future(3), durationMinutes: 60,
        participantIds: [interviewer.userId],
      },
    );
    expect(conflict2.status).toBe(409);
    expect(conflict2.body.error).toBe("INTERVIEW_CONFLICT");
    // Feedback draft private -> submitted immutable, candidate never sees it.
    const fb = await interviewer.client.post(
      `/api/v1/organizations/${orgId}/interviews/${interviewId}/feedback`,
      { rating: 4, recommendation: "yes", strengths: "Clear thinking", notes: "SECRET feedback" },
    );
    expect(fb.status).toBe(201);
    const fbId = fb.body.item.id;
    const managerFb = await manager.client.get(
      `/api/v1/organizations/${orgId}/interviews/${interviewId}/feedback`,
    );
    expect(managerFb.body.items).toHaveLength(0);
    expect((await interviewer.client.post(
      `/api/v1/organizations/${orgId}/interview-feedback/${fbId}/submit`, {},
    )).status).toBe(200);
    expect((await interviewer.client.patch(
      `/api/v1/organizations/${orgId}/interview-feedback/${fbId}`, { notes: "changed" },
    )).status).toBe(409);
    const candidateView = await candidate.client.get(`/api/v1/me/applications/${appId}`);
    expect(JSON.stringify(candidateView.body)).not.toContain("SECRET feedback");
    // Reschedule + complete.
    const rescheduled = await recruiter.client.patch(
      `/api/v1/organizations/${orgId}/interviews/${interviewId}`,
      { scheduledAt: future(4) },
    );
    expect(rescheduled.status).toBe(200);
    const completed = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/interviews/${interviewId}/action`,
      { action: "complete" },
    );
    expect(completed.body.item.status).toBe("completed");
  });

  it("information request round-trip", async () => {
    const req = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/decision`,
      { action: "request_information", message: "Please share your notice period." },
    );
    expect(req.status).toBe(201);
    const mine = await candidate.client.get("/api/v1/me/information-requests");
    expect(mine.body.items.length).toBeGreaterThan(0);
    const responded = await candidate.client.post(
      `/api/v1/me/information-requests/${req.body.item.id}/respond`,
      { response: "30 days" },
    );
    expect(responded.status).toBe(200);
    expect(responded.body.item.status).toBe("responded");
  });

  it("offer lifecycle: approval separation, revision, send, accept != hired, confirm hiring", async () => {
    const created = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/offers`,
      {
        title: "Full-Stack Developer", compensationAmount: 1000000,
        currency: "INR", compensationPeriod: "year", location: "Pune",
        expiresAt: future(14),
      },
    );
    expect(created.status).toBe(201);
    offerId = created.body.item.id;
    // Duplicate active offer blocked.
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/offers`,
      { title: "Dup", compensationAmount: 1 },
    )).status).toBe(409);
    // Candidate cannot see draft offer.
    expect((await candidate.client.get("/api/v1/me/offers")).body.items).toHaveLength(0);
    // Send before approval blocked.
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/offers/${offerId}/action`,
      { action: "send", confirm: true },
    )).status).toBe(409);
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/offers/${offerId}/action`,
      { action: "submit_approval" },
    )).status).toBe(200);
    // Recruiter cannot approve (matrix).
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/offers/${offerId}/action`, { action: "approve" },
    )).status).toBe(403);
    // Manager (team) approves.
    expect((await manager.client.post(
      `/api/v1/organizations/${orgId}/offers/${offerId}/action`, { action: "approve" },
    )).status).toBe(200);
    const sent = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/offers/${offerId}/action`,
      { action: "send", confirm: true },
    );
    expect(sent.status).toBe(200);
    expect(sent.body.item.status).toBe("sent");
    const mine = await candidate.client.get("/api/v1/me/offers");
    expect(mine.body.items).toHaveLength(1);
    expect(mine.body.items[0].current.compensationAmount).toBe(1000000);
    const detail = await candidate.client.get(`/api/v1/me/applications/${appId}`);
    expect(detail.body.item.status).toBe("OFFERED");
    // Confirm hiring before acceptance blocked.
    expect((await owner.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/confirm-hiring`,
      { confirm: true },
    )).status).toBe(409);
    // Revise sent offer -> back to draft, candidate no longer sees it as sent.
    const revised = await recruiter.client.patch(
      `/api/v1/organizations/${orgId}/offers/${offerId}`,
      { compensationAmount: 1100000 },
    );
    expect(revised.status).toBe(200);
    expect(revised.body.item.status).toBe("draft");
    expect(revised.body.item.currentRevision).toBe(2);
    expect(revised.body.item.revisions.find((r: { revisionNumber: number }) => r.revisionNumber === 1).status).toBe("sent");
    // Re-approve + re-send + accept.
    await recruiter.client.post(`/api/v1/organizations/${orgId}/offers/${offerId}/action`, { action: "submit_approval" });
    await manager.client.post(`/api/v1/organizations/${orgId}/offers/${offerId}/action`, { action: "approve" });
    await recruiter.client.post(`/api/v1/organizations/${orgId}/offers/${offerId}/action`, { action: "send", confirm: true });
    const accepted = await candidate.client.post(`/api/v1/me/offers/${offerId}/accept`, { confirm: true });
    expect(accepted.status).toBe(200);
    expect(accepted.body.item.status).toBe("accepted");
    // Acceptance is not hiring yet.
    const afterAccept = await candidate.client.get(`/api/v1/me/applications/${appId}`);
    expect(afterAccept.body.item.status).toBe("OFFERED");
    // Interviewer/viewer cannot confirm; manager can.
    expect((await interviewer.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/confirm-hiring`, { confirm: true },
    )).status).toBe(403);
    const hired = await manager.client.post(
      `/api/v1/organizations/${orgId}/applications/${appId}/confirm-hiring`, { confirm: true },
    );
    expect(hired.status).toBe(200);
    expect(hired.body.item.status).toBe("HIRED");
    const finalDetail = await candidate.client.get(`/api/v1/me/applications/${appId}`);
    expect(finalDetail.body.item.status).toBe("HIRED");
  });
});

describe("B06 bulk, analytics, audit, revocation", () => {
  it("bulk move/tag/assign/reject with per-item results + export minimal PII", async () => {
    const bulk = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/bulk`,
      { action: "tag", applicationIds: [app2Id, app2Id, "missing-id"], tagName: "Bulk tagged" },
    );
    expect(bulk.status).toBe(200);
    expect(bulk.body.item.requested).toBe(2);
    expect(bulk.body.item.succeeded).toBe(1);
    expect(bulk.body.item.failed).toBe(1);
    const assign = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/bulk`,
      { action: "assign", applicationIds: [app2Id], assignedToId: manager.userId },
    );
    expect(assign.body.item.succeeded).toBe(1);
    // Bulk reject needs confirm + reason (human decision).
    expect((await recruiter.client.post(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/bulk`,
      { action: "reject", applicationIds: [app2Id] },
    )).status).toBe(422);
    const rejected = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/bulk`,
      {
        action: "reject", applicationIds: [app2Id], confirm: true,
        rejectionReasonCode: "skills_mismatch",
        candidateNote: "Thank you for applying.",
      },
    );
    expect(rejected.body.item.succeeded).toBe(1);
    const candidate2View = await candidate2.client.get(`/api/v1/me/applications/${app2Id}`);
    expect(candidate2View.body.item.status).toBe("REJECTED");
    // Export: minimal fields, no email/phone.
    const exported = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/export`, {},
    );
    expect(exported.status).toBe(200);
    expect(String(exported.body)).toContain("candidateName");
    expect(String(exported.body)).not.toContain(candidate.email);
    expect((await viewer.client.post(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/export`, {},
    )).status).toBe(403);
  });

  it("dashboard/analytics from actual rows; audit restricted + append-only", async () => {
    const dashboard = await owner.client.get(`/api/v1/organizations/${orgId}/dashboard?range=all`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.item.metrics.totalApplications).toBeGreaterThanOrEqual(2);
    expect(dashboard.body.item.metrics.hired).toBe(1);
    expect(dashboard.body.item.metrics.definitions.conversion).toContain("stage history");
    const analytics = await manager.client.get(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/analytics?range=all`,
    );
    expect(analytics.status).toBe(200);
    expect(analytics.body.item.offerAcceptance.numerator).toBe(1);
    // Interviewer has no analytics grant.
    expect((await interviewer.client.get(`/api/v1/organizations/${orgId}/analytics`)).status).toBe(403);
    // Viewer analytics limited to team jobs (aggregate only).
    const viewerAnalytics = await viewer.client.get(`/api/v1/organizations/${orgId}/analytics?range=all`);
    expect(viewerAnalytics.status).toBe(200);
    expect(JSON.stringify(viewerAnalytics.body)).not.toContain("compensationAmount");
    // Audit: owner/admin only; DB trigger blocks update/delete.
    expect((await recruiter.client.get(`/api/v1/organizations/${orgId}/audit`)).status).toBe(403);
    const audit = await owner.client.get(`/api/v1/organizations/${orgId}/audit`);
    expect(audit.status).toBe(200);
    expect(audit.body.meta.total).toBeGreaterThan(5);
    expect(JSON.stringify(audit.body)).not.toContain("SECRET");
    await expect(
      prisma().recruitmentAuditLog.updateMany({
        where: { organizationId: orgId }, data: { action: "tampered" },
      }),
    ).rejects.toThrow();
  });

  it("removed/suspended member loses access immediately; org suspension read-only", async () => {
    const members = await owner.client.get(`/api/v1/organizations/${orgId}/members`);
    const viewerMember = members.body.items.find((m: { userId: string }) => m.userId === viewer.userId);
    expect((await owner.client.patch(
      `/api/v1/organizations/${orgId}/members/${viewerMember.id}`, { status: "suspended" },
    )).status).toBe(200);
    expect((await viewer.client.get(`/api/v1/organizations/${orgId}`)).status).toBe(404);
    expect((await owner.client.patch(
      `/api/v1/organizations/${orgId}/members/${viewerMember.id}`, { status: "active" },
    )).status).toBe(200);
    expect((await viewer.client.get(`/api/v1/organizations/${orgId}`)).status).toBe(200);
    expect((await owner.client.delete(
      `/api/v1/organizations/${orgId}/members/${viewerMember.id}`,
    )).status).toBe(204);
    expect((await viewer.client.get(`/api/v1/organizations/${orgId}/jobs/${jobId}/candidates`)).status).toBe(404);
    // Platform suspension: members read-only, public jobs hidden.
    await prisma().user.update({ where: { id: owner.userId }, data: { role: "admin" } });
    const { TEST_PASSWORD } = await import("./helpers");
    const platformAdmin = new Client();
    await platformAdmin.post("/api/auth/sign-in/email", { email: owner.email, password: TEST_PASSWORD });
    const suspended = await platformAdmin.post(`/api/v1/admin/organizations/${orgId}/suspension`, { suspended: true });
    expect(suspended.status).toBe(200);
    expect((await recruiter.client.post(`/api/v1/organizations/${orgId}/jobs`, { title: "Blocked Job" })).status).toBe(403);
    const catalogue = await new Client().get(`/api/v1/jobs?q=${encodeURIComponent(suffix)}`);
    expect(catalogue.body.items.filter((j: { id: string }) => j.id === jobId)).toHaveLength(0);
    await platformAdmin.post(`/api/v1/admin/organizations/${orgId}/suspension`, { suspended: false });
    await prisma().user.update({ where: { id: owner.userId }, data: { role: null } });
  });

  it("ownership transfer works and demotes previous owner to admin", async () => {
    const members = await owner.client.get(`/api/v1/organizations/${orgId}/members`);
    const adminMember = members.body.items.find((m: { userId: string }) => m.userId === admin.userId);
    const transferred = await owner.client.post(
      `/api/v1/organizations/${orgId}/transfer-ownership`, { memberId: adminMember.id },
    );
    expect(transferred.status).toBe(200);
    const mine = await owner.client.get("/api/v1/me/organizations");
    const org = mine.body.items.find((o: { id: string }) => o.id === orgId);
    expect(org.role).toBe("admin");
    const adminOrgs = await admin.client.get("/api/v1/me/organizations");
    expect(adminOrgs.body.items.find((o: { id: string }) => o.id === orgId).role).toBe("owner");
  });
});

afterAll(async () => {
  await disconnectPrisma();
});
