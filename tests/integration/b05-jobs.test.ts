import { afterAll, describe, expect, it } from "vitest";
import { Client, disconnectPrisma, prisma, registerUser } from "./helpers";

// B05 integration: real PostgreSQL + API subprocess. Unique users/orgs per
// run; no reliance on demo seed (SEED_DEMO_ACCOUNTS=false in setup).

const suffix = `${Date.now()}`;
let recruiter: Awaited<ReturnType<typeof registerUser>>;
let candidate: Awaited<ReturnType<typeof registerUser>>;
let other: Awaited<ReturnType<typeof registerUser>>;
let orgId = "";
let orgSlug = "";
let jobId = "";
let draftId = "";
const questionIds: string[] = [];

const future = () => new Date(Date.now() + 30 * 86_400_000).toISOString();

describe("B05 organizations + job publication", () => {
  it("creates org with owner membership; public DTO hides members", async () => {
    recruiter = await registerUser("b05-recruiter");
    candidate = await registerUser("b05-candidate");
    other = await registerUser("b05-other");
    const res = await recruiter.client.post("/api/v1/organizations", {
      name: `B05 Test Labs ${suffix}`, industry: "Software",
      headquarters: "Pune, India", websiteUrl: "https://example.com",
    });
    expect(res.status).toBe(201);
    orgId = res.body.item.id;
    orgSlug = res.body.item.slug;
    expect(res.body.item.role).toBe("owner");
    expect(res.body.item.verified).toBe(false);
    const pub = await new Client().get(`/api/v1/companies/${orgSlug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.item.name).toContain("B05 Test Labs");
    expect(pub.body.members).toBeUndefined();
    expect(pub.body.jobs).toEqual([]);
    const unsafe = await recruiter.client.post("/api/v1/organizations", {
      name: `Bad ${suffix}`, websiteUrl: "javascript:alert(1)",
    });
    expect(unsafe.status).toBe(422);
  });

  it("non-member cannot manage; viewer cannot create jobs", async () => {
    const denied = await other.client.post(`/api/v1/organizations/${orgId}/jobs`, { title: "Nope Role" });
    expect(denied.status).toBe(404);
    const addViewer = await recruiter.client.post(`/api/v1/organizations/${orgId}/members`, {
      userId: other.userId, role: "viewer",
    });
    expect(addViewer.status).toBe(201);
    const viewerDenied = await other.client.post(`/api/v1/organizations/${orgId}/jobs`, { title: "Nope Role" });
    expect(viewerDenied.status).toBe(403);
  });

  it("verification is platform-decided, not self-badge", async () => {
    const req = await recruiter.client.post(`/api/v1/organizations/${orgId}/verification-request`, {});
    expect(req.status).toBe(200);
    expect(req.body.item.verification).toBe("pending");
    expect(req.body.item.verified).toBe(false);
    const selfDecide = await recruiter.client.post(`/api/v1/admin/organizations/${orgId}/verification`, { decision: "verified" });
    expect(selfDecide.status).toBe(403);
    await prisma().user.update({ where: { id: recruiter.userId }, data: { role: "admin" } });
    // Role is read from session user; re-login to refresh.
    const { TEST_PASSWORD } = await import("./helpers");
    const admin = new Client();
    const login = await admin.post("/api/auth/sign-in/email", { email: recruiter.email, password: TEST_PASSWORD });
    expect([200, 201]).toContain(login.status);
    const decide = await admin.post(`/api/v1/admin/organizations/${orgId}/verification`, { decision: "verified" });
    expect(decide.status).toBe(200);
    expect(decide.body.item.verified).toBe(true);
    await prisma().user.update({ where: { id: recruiter.userId }, data: { role: null } });
  });

  it("creates draft job + screening, publishes, locks screening", async () => {
    const created = await recruiter.client.post(`/api/v1/organizations/${orgId}/jobs`, {
      title: `Frontend Developer ${suffix}`, category: "Engineering",
      description: "Build React interfaces with JavaScript.",
      responsibilities: ["Ship UI"], requirements: ["JavaScript"],
      employmentType: "full-time", workplaceType: "hybrid", location: "Pune, India",
      experienceMinYears: 0, experienceMaxYears: 2,
      salaryMin: 600000, salaryMax: 1000000, deadlineAt: future(),
      requiredSkills: ["JavaScript", "React"], preferredSkills: ["PostgreSQL"],
    });
    expect(created.status).toBe(201);
    jobId = created.body.item.id;
    expect(created.body.item.status).toBe("DRAFT");
    // Draft is private + unlisted.
    expect((await new Client().get(`/api/v1/jobs/${jobId}`)).status).toBe(404);
    const list = await new Client().get(`/api/v1/jobs?q=${encodeURIComponent(suffix)}`);
    expect(list.body.items).toEqual([]);
    for (const q of [
      { prompt: "Available in 30 days?", type: "yes_no", required: true, position: 0 },
      { prompt: "Years of experience?", type: "numeric", required: true, minValue: 0, maxValue: 50, position: 1 },
      { prompt: "Work link", type: "url", required: false, position: 2 },
    ]) {
      const res = await recruiter.client.post(`/api/v1/jobs/${jobId}/screening-questions`, q);
      expect(res.status).toBe(201);
      questionIds.push(res.body.item.id);
    }
    const badSalary = await recruiter.client.post(`/api/v1/organizations/${orgId}/jobs`, {
      title: "Bad Salary Role", salaryMin: 10, salaryMax: 5,
    });
    expect(badSalary.status).toBe(422);
    const published = await recruiter.client.post(`/api/v1/jobs/${jobId}/publication`, { action: "publish" });
    expect(published.status).toBe(200);
    expect(published.body.item.status).toBe("PUBLISHED");
    expect(published.body.item.acceptingApplications).toBe(true);
    const locked = await recruiter.client.post(`/api/v1/jobs/${jobId}/screening-questions`, {
      prompt: "Late question?", type: "short_text", position: 9,
    });
    expect(locked.status).toBe(409);
    const again = await recruiter.client.post(`/api/v1/jobs/${jobId}/publication`, { action: "publish" });
    expect(again.body.idempotent).toBe(true);
  });
});

describe("B05 catalogue, details, matching, saved, alerts", () => {
  it("catalogue filters + details DTO without private fields", async () => {
    const list = await new Client().get(`/api/v1/jobs?q=${encodeURIComponent(suffix)}&workplaceType=hybrid`);
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].skills.required).toEqual(["JavaScript", "React"]);
    const filteredOut = await new Client().get(`/api/v1/jobs?q=${encodeURIComponent(suffix)}&workplaceType=remote`);
    expect(filteredOut.body.items).toEqual([]);
    const detail = await new Client().get(`/api/v1/jobs/${jobId}`);
    expect(detail.status).toBe(200);
    expect(detail.body.item.screeningQuestions).toHaveLength(3);
    expect(JSON.stringify(detail.body)).not.toContain("internalNote");
    expect(JSON.stringify(detail.body)).not.toContain("candidateId");
    const categories = await new Client().get("/api/v1/jobs/categories");
    expect(categories.body.items.some((c: { category: string }) => c.category === "Engineering")).toBe(true);
    const filters = await new Client().get("/api/v1/jobs/filters");
    expect(filters.body.skills.some((s: { value: string }) => s.value === "JavaScript")).toBe(true);
    const related = await new Client().get(`/api/v1/jobs/${jobId}/related`);
    expect(related.status).toBe(200);
  });

  it("match is explainable; gaps say not represented", async () => {
    const guest = await new Client().get(`/api/v1/jobs/${jobId}/match`);
    expect(guest.status).toBe(401);
    const match = await candidate.client.get(`/api/v1/jobs/${jobId}/match`);
    expect(match.status).toBe(200);
    expect(match.body.item.methodology).toContain("auto-reject");
    expect(match.body.item.disclaimer).toContain("does not mean you lack");
    expect(match.body.item.required.total).toBe(2);
    const gaps = await candidate.client.get(`/api/v1/jobs/${jobId}/skill-gaps`);
    expect(gaps.status).toBe(200);
    const recommended = await candidate.client.get("/api/v1/jobs/recommended");
    expect(recommended.status).toBe(200);
    expect(Array.isArray(recommended.body.items)).toBe(true);
  });

  it("saved jobs idempotent + ownership; alerts CRUD", async () => {
    expect((await candidate.client.put(`/api/v1/me/saved-jobs/${jobId}`, {})).status).toBe(200);
    expect((await candidate.client.put(`/api/v1/me/saved-jobs/${jobId}`, {})).status).toBe(200);
    const saved = await candidate.client.get("/api/v1/me/saved-jobs");
    expect(saved.body.items.filter((j: { id: string }) => j.id === jobId)).toHaveLength(1);
    const otherSaved = await other.client.get("/api/v1/me/saved-jobs");
    expect(otherSaved.body.items.filter((j: { id: string }) => j.id === jobId)).toHaveLength(0);
    const alert = await candidate.client.post("/api/v1/me/job-alerts", { name: "React roles", query: "React" });
    expect(alert.status).toBe(201);
    const alerts = await candidate.client.get("/api/v1/me/job-alerts");
    expect(alerts.body.items.length).toBeGreaterThan(0);
    expect((await candidate.client.delete(`/api/v1/me/job-alerts/${alert.body.item.id}`)).status).toBe(204);
    expect((await candidate.client.delete(`/api/v1/me/saved-jobs/${jobId}`)).status).toBe(204);
    expect((await candidate.client.delete(`/api/v1/me/saved-jobs/${jobId}`)).status).toBe(204);
  });

  it("global search finds published job, excludes after pause", async () => {
    const found = await new Client().get(`/api/v1/search?q=${encodeURIComponent(suffix)}&types=job`);
    expect(found.status).toBe(200);
    expect(found.body.results.some((r: { type: string; id: string }) => r.type === "job" && r.id === jobId)).toBe(true);
    expect(found.body.facets.types.job).toBeGreaterThan(0);
  });
});

describe("B05 draft, documents, submission, privacy", () => {
  it("draft is private, resumable, recruiters cannot see it", async () => {
    const created = await candidate.client.post(`/api/v1/jobs/${jobId}/application-draft`, {});
    expect(created.status).toBe(201);
    draftId = created.body.item.id;
    const resumed = await candidate.client.post(`/api/v1/jobs/${jobId}/application-draft`, {});
    expect(resumed.body.existing).toBe(true);
    expect(resumed.body.item.id).toBe(draftId);
    expect((await other.client.get(`/api/v1/me/applications/${draftId}`)).status).toBe(404);
    const orgView = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${draftId}/transition`, { toStatus: "UNDER_REVIEW" });
    expect(orgView.status).toBe(404);
  });

  it("document upload validates type; signed download is short-lived", async () => {
    const upload = async (name: string, body: string) => {
      const res = await fetch("http://127.0.0.1:4021/api/v1/me/documents/resume", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000", Cookie: candidate.client.cookieHeader(),
          "Content-Type": "application/pdf", "x-file-name": name,
        },
        body,
      });
      return { status: res.status, body: await res.json().catch(() => ({})) };
    };
    const up = await upload("resume.pdf", "%PDF-1.4\n%test resume\n");
    expect(up.status).toBe(201);
    const docId = up.body.item.id;
    expect((await upload("evil.pdf", "MZ executable")).status).toBe(422);
    expect((await upload("evil.exe", "MZ")).status).toBe(422);
    const otherLink = await other.client.post(`/api/v1/me/documents/${docId}/download-link`, {});
    expect(otherLink.status).toBe(404);
    const link = await candidate.client.post(`/api/v1/me/documents/${docId}/download-link`, {});
    expect(link.status).toBe(200);
    expect(link.body.item.expiresInSeconds).toBe(300);
    const download = await fetch(`http://127.0.0.1:4021${link.body.item.url}`);
    expect(download.status).toBe(200);
    expect(await download.text()).toContain("%PDF-");
    const forged = await fetch(`http://127.0.0.1:4021/api/v1/application-documents/${docId}/download?token=forged`);
    expect(forged.status).toBe(403);
    // Attach to draft.
    const patched = await candidate.client.patch(`/api/v1/me/applications/${draftId}`, {
      fullName: "B05 Candidate", email: candidate.email, phone: "+91 90000 00000",
      location: "Pune", coverLetter: "I build React apps.",
      includePortfolio: true, consentShare: true, documentIds: [docId],
      answers: [
        { questionId: questionIds[0], value: true },
        { questionId: questionIds[1], value: 1 },
        { questionId: questionIds[2], value: "https://example.com/work" },
      ],
    });
    expect(patched.status).toBe(200);
    expect(patched.body.item.documents).toHaveLength(1);
  });

  it("submit snapshots, dedupes, notifies; duplicate prevented", async () => {
    const submitted = await candidate.client.post(`/api/v1/me/applications/${draftId}/submit`, {
      idempotencyKey: `b05-submit-${suffix}`,
    });
    expect(submitted.status).toBe(200);
    expect(submitted.body.item.status).toBe("SUBMITTED");
    expect(submitted.body.item.snapshot.data.candidate.fullName).toBe("B05 Candidate");
    expect(submitted.body.item.answers).toHaveLength(3);
    const replay = await candidate.client.post(`/api/v1/me/applications/${draftId}/submit`, {
      idempotencyKey: `b05-submit-${suffix}`,
    });
    expect(replay.body.idempotent).toBe(true);
    const duplicate = await candidate.client.post(`/api/v1/jobs/${jobId}/applications`, {
      fullName: "B05 Candidate", email: candidate.email, consentShare: true,
    });
    expect(duplicate.status).toBe(409);
    const notifications = await prisma().notification.findMany({
      where: { userId: candidate.userId, type: "application_submitted" },
    });
    expect(notifications.length).toBe(1);
    const editLocked = await candidate.client.patch(`/api/v1/me/applications/${draftId}`, { coverLetter: "changed" });
    expect(editLocked.status).toBe(409);
  });

  it("candidate cannot self-shortlist; org transition hides internal note", async () => {
    const self = await candidate.client.post(`/api/v1/me/applications/${draftId}/transition`, { toStatus: "SHORTLISTED" });
    expect(self.status).toBe(403);
    const moved = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${draftId}/transition`,
      { toStatus: "UNDER_REVIEW", candidateNote: "We are reviewing.", internalNote: "SECRET internal" });
    expect(moved.status).toBe(200);
    const timeline = await candidate.client.get(`/api/v1/me/applications/${draftId}/timeline`);
    expect(JSON.stringify(timeline.body)).not.toContain("SECRET internal");
    expect(JSON.stringify(timeline.body)).toContain("We are reviewing.");
    const invalid = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${draftId}/transition`, { toStatus: "HIRED" });
    expect(invalid.status).toBe(409);
    const shortlist = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${draftId}/transition`, { toStatus: "SHORTLISTED" });
    expect(shortlist.status).toBe(200);
  });

  it("interview scheduling + candidate read + reschedule request", async () => {
    const created = await recruiter.client.post(
      `/api/v1/organizations/${orgId}/applications/${draftId}/interviews`,
      {
        scheduledAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
        timezone: "Asia/Kolkata", durationMinutes: 45, type: "video",
        meetingUrl: "https://example.com/meet",
      });
    expect(created.status).toBe(201);
    const mine = await candidate.client.get("/api/v1/me/interviews");
    expect(mine.body.items).toHaveLength(1);
    expect(mine.body.items[0].meetingUrl).toContain("example.com");
    const otherInterviews = await other.client.get("/api/v1/me/interviews");
    expect(otherInterviews.body.items).toHaveLength(0);
    const reschedule = await candidate.client.post(
      `/api/v1/me/interviews/${created.body.item.id}/reschedule-request`, { reason: "Conflict" });
    expect(reschedule.status).toBe(200);
    expect(reschedule.body.item.status).toBe("reschedule_requested");
    const detail = await candidate.client.get(`/api/v1/me/applications/${draftId}`);
    expect(detail.body.item.status).toBe("INTERVIEW_SCHEDULED");
  });

  it("my applications list/summary/analytics from real rows", async () => {
    const list = await candidate.client.get("/api/v1/me/applications?tab=active");
    expect(list.body.items.some((a: { id: string }) => a.id === draftId)).toBe(true);
    const summary = await candidate.client.get("/api/v1/me/applications/summary");
    expect(summary.body.item.active).toBeGreaterThan(0);
    expect(summary.body.item.responseRate).toBeNull();
    const analytics = await candidate.client.get("/api/v1/me/application-analytics");
    expect(analytics.body.item.weekly).toHaveLength(12);
    const external = await candidate.client.post("/api/v1/me/external-applications", {
      company: "External Co", title: "Dev", url: "https://example.com/job",
    });
    expect(external.status).toBe(201);
    expect(external.body.item.external.label).toContain("did not submit");
  });

  it("pause blocks new applications; existing stays accessible; withdraw works", async () => {
    const paused = await recruiter.client.post(`/api/v1/jobs/${jobId}/publication`, { action: "pause" });
    expect(paused.status).toBe(200);
    const catalogue = await new Client().get(`/api/v1/jobs?q=${encodeURIComponent(suffix)}`);
    expect(catalogue.body.items).toEqual([]);
    const search = await new Client().get(`/api/v1/search?q=${encodeURIComponent(suffix)}&types=job`);
    expect(search.body.results.filter((r: { id: string }) => r.id === jobId)).toEqual([]);
    const newcomer = await registerUser("b05-newcomer");
    const blocked = await newcomer.client.post(`/api/v1/jobs/${jobId}/application-draft`, {});
    expect(blocked.status).toBe(409);
    const detail = await candidate.client.get(`/api/v1/me/applications/${draftId}`);
    expect(detail.status).toBe(200);
    const withdrawn = await candidate.client.post(`/api/v1/me/applications/${draftId}/withdraw`, {});
    expect(withdrawn.status).toBe(200);
    expect(withdrawn.body.item.status).toBe("WITHDRAWN");
    const again = await candidate.client.post(`/api/v1/me/applications/${draftId}/withdraw`, {});
    expect(again.body.idempotent).toBe(true);
  });

  it("expired job rejects submission at submit time", async () => {
    const created = await recruiter.client.post(`/api/v1/organizations/${orgId}/jobs`, {
      title: `Expiring Role ${suffix}`, description: "Soon expired.",
      deadlineAt: future(), requiredSkills: ["JavaScript"],
    });
    const expiringId = created.body.item.id;
    await recruiter.client.post(`/api/v1/jobs/${expiringId}/publication`, { action: "publish" });
    const draft = await other.client.post(`/api/v1/jobs/${expiringId}/application-draft`, {});
    expect(draft.status).toBe(201);
    await other.client.patch(`/api/v1/me/applications/${draft.body.item.id}`, {
      fullName: "Other", email: other.email, consentShare: true,
    });
    await prisma().job.update({
      where: { id: expiringId },
      data: {
        publishedAt: new Date(Date.now() - 86_400_000),
        deadlineAt: new Date(Date.now() - 1000),
      },
    });
    const submit = await other.client.post(`/api/v1/me/applications/${draft.body.item.id}/submit`, {});
    expect(submit.status).toBe(409);
    const detail = await new Client().get(`/api/v1/jobs/${expiringId}`);
    expect(detail.body.item.availability).toBe("expired");
    expect(detail.body.item.acceptingApplications).toBe(false);
  });
});

afterAll(async () => {
  await disconnectPrisma();
});
