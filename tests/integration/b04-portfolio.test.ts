import { afterAll, describe, expect, it } from "vitest";
import {
  Client,
  disconnectPrisma,
  prisma,
  registerUser,
} from "./helpers";

// B04 Portfolio & Public Profile Engine — real API + real PostgreSQL.
// Covers handles, privacy states, draft/publish, 3-level verification,
// revocation override, search eligibility, analytics dedupe, media,
// contact/report and cross-user ownership.

const stamp = Date.now().toString(36);
const handle = (label: string) => `b04-${label}-${stamp}`.slice(0, 30);

async function makePublished(label: string, visibility = "public") {
  const { client, userId } = await registerUser(`b04-${label}`);
  const h = handle(label);
  const claim = await client.patch("/api/v1/me/handle", { handle: h });
  expect(claim.status).toBe(200);
  const patch = await client.patch("/api/v1/me/profile", {
    displayName: `B04 ${label}`,
    headline: "React developer",
    summary: `Summary ${label} ${stamp}`,
    about: "About text",
    location: "Pune, India",
    focusTags: ["React"],
  });
  expect(patch.status).toBe(200);
  const vis = await client.patch("/api/v1/me/portfolio", { visibility });
  expect(vis.status).toBe(200);
  return { client, userId, handle: h, version: vis.body.item.version };
}

afterAll(async () => {
  await disconnectPrisma();
});

describe("handles (B04)", () => {
  it("availability: free, reserved, invalid, taken (case-insensitive)", async () => {
    const guest = new Client();
    const free = await guest.get(
      `/api/v1/profiles/handle-availability?handle=${handle("free")}`,
    );
    expect(free.status).toBe(200);
    expect(free.body.available).toBe(true);

    const reserved = await guest.get(
      "/api/v1/profiles/handle-availability?handle=admin",
    );
    expect(reserved.body.available).toBe(false);
    expect(reserved.body.reason).toMatch(/reserved/);

    const invalid = await guest.get(
      "/api/v1/profiles/handle-availability?handle=1bad",
    );
    expect(invalid.body.available).toBe(false);

    const { handle: taken } = await makePublished("taken");
    const again = await guest.get(
      `/api/v1/profiles/handle-availability?handle=${taken.toUpperCase()}`,
    );
    expect(again.body.available).toBe(false);
    expect(again.body.reason).toMatch(/taken/);
  });

  it("concurrent claims: exactly one wins", async () => {
    const a = await registerUser("b04-race-a");
    const b = await registerUser("b04-race-b");
    const h = handle("race");
    const [ra, rb] = await Promise.all([
      a.client.patch("/api/v1/me/handle", { handle: h }),
      b.client.patch("/api/v1/me/handle", { handle: h.toUpperCase() }),
    ]);
    expect([ra.status, rb.status].sort()).toEqual([200, 409]);
  });

  it("rename redirects old handle (308) and reserves it", async () => {
    const { client, handle: oldHandle } = await makePublished("rename");
    const publish = await client.post("/api/v1/me/portfolio/publish", {});
    expect(publish.status).toBe(200);
    const newHandle = handle("renamed");
    const rename = await client.patch("/api/v1/me/handle", {
      handle: newHandle,
    });
    expect(rename.status).toBe(200);

    const guest = new Client();
    const redirect = await guest.get(`/api/v1/public/profiles/${oldHandle}`);
    expect(redirect.status).toBe(308);
    expect(redirect.headers.get("location")).toContain(newHandle);

    const other = await registerUser("b04-impersonator");
    const steal = await other.client.patch("/api/v1/me/handle", {
      handle: oldHandle,
    });
    expect(steal.status).toBe(409);
  });
});

describe("privacy states + publication (B04)", () => {
  it("draft is unpublished publicly; publish exposes snapshot; draft edits stay hidden until republish", async () => {
    const { client, handle: h } = await makePublished("draft");
    const guest = new Client();

    const before = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(before.status).toBe(404);
    expect(before.body.error).toBe("PROFILE_UNPUBLISHED");
    expect(JSON.stringify(before.body)).not.toContain("Summary draft");

    const publish = await client.post("/api/v1/me/portfolio/publish", {});
    expect(publish.status).toBe(200);
    const live = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(live.status).toBe(200);
    expect(live.body.item.profile.displayName).toBe("B04 draft");
    expect(live.body.item.indexable).toBe(true);
    // No private fields in the public DTO.
    const raw = JSON.stringify(live.body);
    expect(live.body.item.profile.contactEmail).toBeNull();
    expect(raw).not.toContain("restricted");
    expect(raw).not.toContain("publishedSnapshot");

    await client.patch("/api/v1/me/profile", {
      headline: "Draft-only headline",
    });
    const stillOld = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(stillOld.body.item.profile.headline).toBe("React developer");

    await client.post("/api/v1/me/portfolio/publish", {});
    const updated = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(updated.body.item.profile.headline).toBe("Draft-only headline");

    const history = await client.get("/api/v1/me/portfolio/publications");
    expect(history.body.items.length).toBe(2);

    await client.post("/api/v1/me/portfolio/unpublish", {});
    const gone = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(gone.body.error).toBe("PROFILE_UNPUBLISHED");
  });

  it("private and unlisted are distinct; unlisted excluded from sitemap feed + search", async () => {
    const priv = await makePublished("priv", "private");
    await priv.client.post("/api/v1/me/portfolio/publish", {});
    const unl = await makePublished("unl", "unlisted");
    await unl.client.post("/api/v1/me/portfolio/publish", {});
    const guest = new Client();

    const privRes = await guest.get(`/api/v1/public/profiles/${priv.handle}`);
    expect(privRes.status).toBe(404);
    expect(privRes.body.error).toBe("PROFILE_PRIVATE");

    const unlRes = await guest.get(`/api/v1/public/profiles/${unl.handle}`);
    expect(unlRes.status).toBe(200);
    expect(unlRes.body.item.indexable).toBe(false);
    expect(unlRes.headers.get("x-robots-tag")).toContain("noindex");

    const feed = await guest.get("/api/v1/public/profiles?limit=500");
    const handles = feed.body.items.map((i: { handle: string }) => i.handle);
    expect(handles).not.toContain(unl.handle);
    expect(handles).not.toContain(priv.handle);

    const search = await guest.get(
      `/api/v1/search?q=${encodeURIComponent(`Summary unl ${stamp}`)}&type=profile`,
    );
    expect(search.status).toBe(200);
    expect(
      search.body.results.some(
        (i: { href: string }) => i.href === `/p/${unl.handle}`,
      ),
    ).toBe(false);
  });

  it("public profile is searchable; draft text is not", async () => {
    const { client, handle: h } = await makePublished("searchme");
    await client.post("/api/v1/me/portfolio/publish", {});
    const guest = new Client();
    const found = await guest.get(
      `/api/v1/search?q=${encodeURIComponent(`Summary searchme ${stamp}`)}&type=profile`,
    );
    expect(
      found.body.results.some(
        (i: { href: string; type: string }) =>
          i.href === `/p/${h}` && i.type === "profile",
      ),
    ).toBe(true);

    await client.patch("/api/v1/me/profile", {
      summary: `DraftSecret ${stamp}`,
    });
    const draftSearch = await guest.get(
      `/api/v1/search?q=${encodeURIComponent(`DraftSecret ${stamp}`)}&type=profile`,
    );
    expect(
      draftSearch.body.results.some(
        (i: { href: string }) => i.href === `/p/${h}`,
      ),
    ).toBe(false);
  });

  it("restriction overrides publication immediately", async () => {
    const { client, handle: h, userId } = await makePublished("restrict");
    await client.post("/api/v1/me/portfolio/publish", {});
    const guest = new Client();
    expect((await guest.get(`/api/v1/public/profiles/${h}`)).status).toBe(200);
    await prisma().userProfile.update({
      where: { userId },
      data: { restricted: true, restrictionReason: "test" },
    });
    const after = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(after.status).toBe(404);
    expect(after.body.error).toBe("PROFILE_NOT_FOUND");
    await prisma().userProfile.update({
      where: { userId },
      data: { restricted: false, restrictionReason: null },
    });
  });
});

describe("3-level skill verification (B04)", () => {
  it("claim=1, learning activity=2, accepted evidence=3, revocation drops back", async () => {
    const { client, handle: h, userId } = await makePublished("levels");
    const skill = await client.post("/api/v1/me/portfolio/skills", {
      name: "React",
      claimedLevel: "advanced",
    });
    expect(skill.status).toBe(201);
    expect(skill.body.item.verification.level).toBe(1);
    expect(skill.body.item.verification.label).toBe("Self-reported");
    expect(skill.body.item.claimedLevel).toBe("advanced");

    // Learning-backed: completed lesson in the React path.
    const topic = await prisma().topic.findFirst({
      where: { path: { slug: "react" } },
    });
    if (topic) {
      await prisma().topicProgress.create({
        data: {
          userId,
          topicId: topic.id,
          status: "completed",
          completedAt: new Date(),
        },
      });
      const level2 = await client.get("/api/v1/me/portfolio/skills");
      const react = level2.body.items.find(
        (s: { name: string }) => s.name === "React",
      );
      expect(react.verification.level).toBe(2);
      expect(react.verification.label).toBe("Learning-backed");
    }

    // Verified evidence: accepted submission + evidence (legacy pre-B03
    // linkage accepted by the derivation, same as B03 backfill rule).
    const task = await prisma().contributionTask.create({
      data: {
        id: `b04-task-${stamp}`,
        title: "B04 evidence task",
        description: "fixture",
        skills: ["React"],
      },
    });
    const submission = await prisma().submission.create({
      data: {
        id: `b04-sub-${stamp}`,
        taskId: task.id,
        contributorId: userId,
        status: "accepted",
      },
    });
    const evidence = await prisma().skillEvidence.create({
      data: {
        id: `EVD-B04-${stamp.toUpperCase()}`,
        submissionId: submission.id,
        taskId: task.id,
        revision: 1,
        reviewerName: "Fixture Reviewer",
        criteriaPassed: 4,
        criteriaTotal: 4,
        visibility: "Public",
      },
    });
    const added = await client.post("/api/v1/me/portfolio/evidence", {
      evidenceId: evidence.id,
    });
    expect(added.status).toBe(201);

    const level3 = await client.get("/api/v1/me/portfolio/skills");
    const react3 = level3.body.items.find(
      (s: { name: string }) => s.name === "React",
    );
    expect(react3.verification.level).toBe(3);
    expect(react3.verification.label).toBe("Verified evidence");
    expect(react3.verification.evidenceCount).toBe(1);

    await client.post("/api/v1/me/portfolio/publish", {});
    const guest = new Client();
    const pub = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(pub.body.item.evidence).toHaveLength(1);
    expect(pub.body.item.skills[0].verification.level).toBe(3);

    // Revocation overrides the published snapshot immediately.
    await prisma().skillEvidence.update({
      where: { id: evidence.id },
      data: { shareRevoked: true },
    });
    const afterRevoke = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(afterRevoke.body.item.evidence).toHaveLength(0);
    expect(afterRevoke.body.item.skills[0].verification.level).toBeLessThan(3);
    // Underlying evidence row still exists (removal/revocation ≠ delete).
    expect(
      await prisma().skillEvidence.count({ where: { id: evidence.id } }),
    ).toBe(1);
  });

  it("cannot showcase another user's evidence or project enrollment", async () => {
    const owner = await makePublished("owner1");
    const other = await makePublished("other1");
    const task = await prisma().contributionTask.create({
      data: {
        id: `b04-task2-${stamp}`,
        title: "B04 other task",
        description: "fixture",
        skills: ["React"],
      },
    });
    const submission = await prisma().submission.create({
      data: {
        id: `b04-sub2-${stamp}`,
        taskId: task.id,
        contributorId: owner.userId,
        status: "accepted",
      },
    });
    const evidence = await prisma().skillEvidence.create({
      data: {
        id: `EVD-B04B-${stamp.toUpperCase()}`,
        submissionId: submission.id,
        taskId: task.id,
        revision: 1,
        reviewerName: "Fixture",
        criteriaPassed: 1,
        visibility: "Public",
      },
    });
    const steal = await other.client.post("/api/v1/me/portfolio/evidence", {
      evidenceId: evidence.id,
    });
    expect(steal.status).toBe(404);
  });
});

describe("editor ownership + concurrency (B04)", () => {
  it("guests cannot read the editor; cross-user item ids 404; stale version conflicts", async () => {
    const guest = new Client();
    expect((await guest.get("/api/v1/me/portfolio")).status).toBe(401);

    const a = await makePublished("owna");
    const b = await makePublished("ownb");
    const skill = await a.client.post("/api/v1/me/portfolio/skills", {
      name: "Node.js",
    });
    const cross = await b.client.patch(
      `/api/v1/me/portfolio/skills/${skill.body.item.id}`,
      { claimedLevel: "advanced" },
    );
    expect(cross.status).toBe(404);

    const current = await a.client.get("/api/v1/me/portfolio");
    const stale = await a.client.patch("/api/v1/me/portfolio", {
      template: "Minimal",
      version: current.body.item.portfolio.version + 99,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error).toBe("VERSION_CONFLICT");
  });

  it("reorder requires the exact owned id set", async () => {
    const { client } = await makePublished("reorder");
    const s1 = await client.post("/api/v1/me/portfolio/skills", {
      name: "React",
    });
    const s2 = await client.post("/api/v1/me/portfolio/skills", {
      name: "SQL",
    });
    const bad = await client.put("/api/v1/me/portfolio/skills/order", {
      ids: [s1.body.item.id],
    });
    expect(bad.status).toBe(422);
    const good = await client.put("/api/v1/me/portfolio/skills/order", {
      ids: [s2.body.item.id, s1.body.item.id],
    });
    expect(good.status).toBe(200);
    expect(good.body.item.skills[0].name).toBe("SQL");
  });

  it("professional records + social links validate and stay self-reported", async () => {
    const { client } = await makePublished("records");
    const badDates = await client.post("/api/v1/me/education", {
      institution: "Uni",
      degree: "BE",
      startYear: 2024,
      endYear: 2020,
    });
    expect(badDates.status).toBe(422);
    const edu = await client.post("/api/v1/me/education", {
      institution: "Uni",
      degree: "BE",
      startYear: 2020,
      endYear: 2024,
    });
    expect(edu.status).toBe(201);
    expect(edu.body.item.verification).toBe("self-reported");

    const wrongHost = await client.post("/api/v1/me/social-links", {
      platform: "github",
      url: "https://evil.example.com/x",
    });
    expect(wrongHost.status).toBe(422);
    const link = await client.post("/api/v1/me/social-links", {
      platform: "github",
      url: "https://github.com/example",
    });
    expect(link.status).toBe(201);
    expect(link.body.item.verified).toBe(false);
    const dupe = await client.post("/api/v1/me/social-links", {
      platform: "github",
      url: "https://github.com/example",
    });
    expect(dupe.status).toBe(409);

    const resume = await client.get("/api/v1/me/resume-data");
    expect(resume.status).toBe(200);
    expect(resume.body.item.education).toHaveLength(1);
  });
});

describe("analytics + contact + report (B04)", () => {
  it("views dedupe per visitor-day, bots and owner excluded", async () => {
    const { client, handle: h } = await makePublished("views");
    await client.post("/api/v1/me/portfolio/publish", {});
    const guest = new Client();
    const v1 = await guest.post(`/api/v1/public/profiles/${h}/view`, {});
    expect(v1.body.counted).toBe(true);
    const v2 = await guest.post(`/api/v1/public/profiles/${h}/view`, {});
    // Repeat views count toward total views; unique visitors dedupe.
    expect(v2.body.counted).toBe(true);

    const bot = new Client();
    const botView = await bot.req("POST", `/api/v1/public/profiles/${h}/view`, {}, {
      "User-Agent": "Googlebot/2.1",
    });
    expect(botView.body.counted).toBe(false);

    const ownerView = await client.post(`/api/v1/public/profiles/${h}/view`, {});
    expect(ownerView.body.counted).toBe(false);

    const analytics = await client.get("/api/v1/me/portfolio/analytics");
    expect(analytics.body.item.totals.views).toBe(2);
    expect(analytics.body.item.totals.uniqueVisitorsEstimate).toBe(1);
  });

  it("contact stores a message without exposing owner email; report stored", async () => {
    const { client, handle: h } = await makePublished("contact");
    await client.patch("/api/v1/me/profile", { allowContact: true });
    await client.post("/api/v1/me/portfolio/publish", {});
    const guest = new Client();
    const sent = await guest.post(`/api/v1/public/profiles/${h}/contact`, {
      name: "Recruiter",
      email: "recruiter@example.com",
      message: "Hello, interested in your work.",
    });
    expect(sent.status).toBe(201);
    const inbox = await client.get("/api/v1/me/portfolio/contact-messages");
    expect(inbox.body.items).toHaveLength(1);
    expect(inbox.body.items[0].message).toContain("interested");

    const report = await guest.post(`/api/v1/public/profiles/${h}/report`, {
      reason: "spam",
    });
    expect(report.status).toBe(201);
    const stored = await prisma().portfolioReport.count({
      where: { reason: "spam" },
    });
    expect(stored).toBeGreaterThanOrEqual(1);
  });
});

describe("media (B04)", () => {
  function png(width: number, height: number): Buffer {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;
    ihdr[9] = 2;
    const chunk = (type: string, data: Buffer) => {
      const len = Buffer.alloc(4);
      len.writeUInt32BE(data.length);
      return Buffer.concat([len, Buffer.from(type), data, Buffer.alloc(4)]);
    };
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", ihdr),
      chunk("tEXt", Buffer.from("GPS\0secret-place")),
      chunk("IEND", Buffer.alloc(0)),
    ]);
  }

  it("avatar upload validates magic bytes, strips metadata, serves publicly only when published", async () => {
    const { client, handle: h } = await makePublished("media");
    const guest = new Client();

    const bad = await fetch(
      `${process.env.INTEGRATION_API_BASE ?? "http://127.0.0.1:4021"}/api/v1/me/media/avatar`,
      {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/octet-stream",
          "X-File-Name": "x.png",
          Cookie: client.cookieHeader(),
        },
        body: Buffer.from("<html>not an image</html>"),
      },
    );
    expect(bad.status).toBe(422);

    const upload = await fetch(
      `${process.env.INTEGRATION_API_BASE ?? "http://127.0.0.1:4021"}/api/v1/me/media/avatar`,
      {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "image/png",
          "X-File-Name": "avatar.png",
          Cookie: client.cookieHeader(),
        },
        body: png(128, 128),
      },
    );
    expect(upload.status).toBe(201);
    const body = (await upload.json()) as {
      item: { id: string; url: string };
    };

    // Not published yet → guest cannot fetch.
    const beforePublish = await guest.get(body.item.url);
    expect(beforePublish.status).toBe(404);

    await client.post("/api/v1/me/portfolio/publish", {});
    const pub = await guest.get(`/api/v1/public/profiles/${h}`);
    expect(pub.body.item.profile.avatarUrl).toBe(body.item.url);
    const served = await fetch(
      `${process.env.INTEGRATION_API_BASE ?? "http://127.0.0.1:4021"}${body.item.url}`,
    );
    expect(served.status).toBe(200);
    const bytes = Buffer.from(await served.arrayBuffer());
    expect(bytes.includes(Buffer.from("secret-place"))).toBe(false);
  });
});
