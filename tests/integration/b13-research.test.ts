import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  API_BASE,
  Client,
  disconnectPrisma,
  prisma,
  registerUser,
} from "./helpers";

// B13 integration: real PostgreSQL + API subprocess + deterministic
// provider fixtures (global-setup points *_API_BASE_URL at a local
// fixture server; no live provider calls). Covers catalogue/FTS,
// discovery labelling, import preview/confirm dedupe, bulk BibTeX,
// library privacy, collection sharing (metadata only), document
// owner-only download, annotation ownership, notebook revision
// conflict, bibliography export, discussions, save-as-resource,
// reports, analytics, admin restriction, global search integration
// and B14 institution research wiring.

type User = Awaited<ReturnType<typeof registerUser>>;
let alice: User, bob: User, admin: User;
let attentionId = "";
let natureId = "";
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
      data: { userId, roleId: role.id, reason: "B13 integration test grant" },
    });
  }
}

beforeAll(async () => {
  [alice, bob, admin] = await Promise.all([
    registerUser("b13-alice"),
    registerUser("b13-bob"),
    registerUser("b13-admin"),
  ]);
  await grantPlatformRole(admin.userId, "PLATFORM_ADMIN");
  const catalogue = await alice.client.get(
    "/api/v1/research/papers?q=Attention%20Is%20All%20You%20Need",
  );
  expect(catalogue.status, JSON.stringify(catalogue.body)).toBe(200);
  attentionId = catalogue.body.items[0].id;
  const nature = await alice.client.get(
    "/api/v1/research/papers?q=Deep%20learning&sort=title",
  );
  natureId = nature.body.items.find(
    (p: { title: string }) => p.title === "Deep learning",
  ).id;
  expect(attentionId).toBeTruthy();
  expect(natureId).toBeTruthy();
}, 180_000);

afterAll(async () => {
  await disconnectPrisma();
});

describe("seeded catalogue + providers", () => {
  it("seeded papers exist with verified identifiers, demo labelled", async () => {
    const db = prisma();
    const papers = await db.researchPaper.findMany({
      select: { title: true, isDemo: true },
    });
    expect(papers.length).toBeGreaterThanOrEqual(6);
    const demo = papers.filter((p: { isDemo: boolean }) => p.isDemo);
    expect(demo.length).toBeGreaterThanOrEqual(1);
    const identifiers = await db.researchIdentifier.findMany({
      select: { kind: true, value: true },
    });
    expect(identifiers).toContainEqual({ kind: "ARXIV", value: "1706.03762" });
    expect(identifiers).toContainEqual({
      kind: "DOI",
      value: "10.1038/nature14539",
    });
  });

  it("providers endpoint reports config without secrets", async () => {
    const res = await alice.client.get("/api/v1/research/providers");
    expect(res.status).toBe(200);
    expect(res.body.items.map((i: { provider: string }) => i.provider)).toEqual([
      "crossref", "openalex", "arxiv", "semantic-scholar",
    ]);
    expect(JSON.stringify(res.body)).not.toContain("integration@example.org");
    const crossref = res.body.items[0];
    expect(crossref.mode).toContain("polite");
  });

  it("catalogue filters + paper detail workspace is owner-scoped", async () => {
    const filtered = await alice.client.get(
      "/api/v1/research/papers?oaStatus=OPEN_ACCESS&yearFrom=2016&yearTo=2020",
    );
    expect(filtered.status).toBe(200);
    expect(
      filtered.body.items.every(
        (p: { oaStatus: string }) => p.oaStatus === "OPEN_ACCESS",
      ),
    ).toBe(true);
    const detail = await bob.client.get(
      `/api/v1/research/papers/${attentionId}`,
    );
    expect(detail.status).toBe(200);
    expect(detail.body.item.title).toBe("Attention Is All You Need");
    expect(detail.body.workspace.library).toBeNull();
    // Legacy stub path now serves the same handler.
    const legacy = await bob.client.get(`/api/v1/papers/${attentionId}`);
    expect(legacy.status).toBe(200);
    expect(legacy.body.item.id).toBe(attentionId);
  });
});

describe("discovery + import (provider fixtures)", () => {
  it("discover labels source, flags duplicates, persists nothing", async () => {
    const before = await prisma().researchPaper.count();
    const res = await alice.client.get(
      "/api/v1/research/discover?provider=openalex&q=attention",
    );
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.persisted).toBe(false);
    expect(res.body.attribution).toContain("OpenAlex");
    expect(res.body.items[0].paper.title).toBe("Attention Is All You Need");
    expect(res.body.items[0].existingPaperId).toBe(attentionId);
    expect(await prisma().researchPaper.count()).toBe(before);
  });

  it("import preview via DOI resolves Crossref fixture + dedupe", async () => {
    const res = await alice.client.post("/api/v1/research/import/preview", {
      doi: "https://doi.org/10.1038/nature14539",
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.source).toBe("crossref");
    expect(res.body.item.title).toBe("Deep learning");
    expect(res.body.duplicate.kind).toBe("exact-identifier");
    expect(res.body.duplicate.paperId).toBe(natureId);
    expect(res.body.persisted).toBe(false);
  });

  it("import preview rejects non-allowlisted URLs without fetching", async () => {
    const res = await alice.client.post("/api/v1/research/import/preview", {
      url: "https://evil.example/paper",
    });
    expect(res.status).toBe(422);
    expect(res.body.error).toBe("URL_NOT_ALLOWED");
  });

  it("confirm reuses canonical paper and adds to library", async () => {
    const preview = await alice.client.post("/api/v1/research/import/preview", {
      arxivId: "1706.03762",
    });
    expect(preview.status, JSON.stringify(preview.body)).toBe(200);
    expect(preview.body.source).toBe("arxiv");
    const confirm = await alice.client.post("/api/v1/research/import/confirm", {
      paper: preview.body.item,
    });
    expect(confirm.status, JSON.stringify(confirm.body)).toBe(200);
    expect(confirm.body.created).toBe(false);
    expect(confirm.body.reused).toBe(true);
    expect(confirm.body.item.id).toBe(attentionId);
    expect(confirm.body.library.paperId).toBe(attentionId);
  });

  it("manual import creates, second import dedupes by DOI", async () => {
    const manual = {
      title: `Integration Manual Paper ${stamp}`,
      year: 2024,
      venue: "Integration Proceedings",
      type: "conference-paper",
      authors: [{ name: "Alice Example" }],
      doi: `10.5555/integration.${stamp}`,
    };
    const preview = await alice.client.post("/api/v1/research/import/preview", {
      manual,
    });
    expect(preview.status, JSON.stringify(preview.body)).toBe(200);
    expect(preview.body.duplicate).toBeNull();
    const first = await alice.client.post("/api/v1/research/import/confirm", {
      paper: preview.body.item,
    });
    expect(first.status).toBe(201);
    expect(first.body.created).toBe(true);
    const second = await bob.client.post("/api/v1/research/import/confirm", {
      paper: preview.body.item,
    });
    expect(second.status).toBe(200);
    expect(second.body.item.id).toBe(first.body.item.id);
  });

  it("bulk BibTeX preview/commit with per-record errors", async () => {
    const text = `@article{bulk${stamp},
  title = {Bulk Imported Paper ${stamp}},
  author = {Doe, Jane},
  journal = {Journal of Integration},
  year = {2023},
  doi = {10.5555/bulk.${stamp}}
}
@article{broken${stamp},
  author = {No Title}
}`;
    const preview = await alice.client.post("/api/v1/research/import/bibtex", {
      text,
      mode: "preview",
    });
    expect(preview.status, JSON.stringify(preview.body)).toBe(200);
    expect(preview.body.items).toHaveLength(1);
    expect(preview.body.errors).toHaveLength(1);
    expect(preview.body.persisted).toBe(false);
    const commit = await alice.client.post("/api/v1/research/import/bibtex", {
      text,
      mode: "commit",
    });
    expect(commit.status, JSON.stringify(commit.body)).toBe(200);
    expect(commit.body.items[0].created).toBe(true);
    const again = await alice.client.post("/api/v1/research/import/bibtex", {
      text,
      mode: "commit",
    });
    expect(again.body.items[0].created).toBe(false);
    expect(again.body.items[0].paperId).toBe(commit.body.items[0].paperId);
  });
});

describe("library privacy + progress", () => {
  it("library is private per user; progress and completion work", async () => {
    await bob.client.post("/api/v1/research/library", {
      paperId: natureId,
      status: "READING",
    });
    const aliceLibrary = await alice.client.get("/api/v1/research/library");
    expect(
      aliceLibrary.body.items.some(
        (i: { paperId: string }) => i.paperId === natureId,
      ),
    ).toBe(false);
    const progress = await bob.client.patch(
      `/api/v1/research/library/${natureId}/progress`,
      { lastPage: 5, status: "COMPLETED" },
    );
    expect(progress.status, JSON.stringify(progress.body)).toBe(200);
    expect(progress.body.item.status).toBe("COMPLETED");
    expect(progress.body.item.completedAt).toBeTruthy();
    const completed = await bob.client.get("/api/v1/research/library/completed");
    expect(
      completed.body.items.some(
        (i: { paperId: string }) => i.paperId === natureId,
      ),
    ).toBe(true);
    const patch = await bob.client.patch(
      `/api/v1/research/library/${natureId}`,
      { favorite: true, tags: ["review"] },
    );
    expect(patch.body.item.favorite).toBe(true);
    // Bob cannot patch Alice's entry (indistinguishable 404).
    const foreign = await bob.client.patch(
      `/api/v1/research/library/${attentionId}`,
      { favorite: true },
    );
    expect(foreign.status).toBe(404);
  });
});

describe("collections sharing (metadata only)", () => {
  let collectionId = "";
  it("private collection hidden, public collection metadata-only", async () => {
    const created = await alice.client.post("/api/v1/research/collections", {
      title: `Alice Reading List ${stamp}`,
      visibility: "PRIVATE",
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    collectionId = created.body.item.id;
    await alice.client.post(
      `/api/v1/research/collections/${collectionId}/items`,
      { paperId: attentionId },
    );
    const hidden = await bob.client.get(
      `/api/v1/research/collections/${collectionId}`,
    );
    expect(hidden.status).toBe(404);
    const hiddenPublic = await bob.client.get(
      `/api/v1/research/collections/public/${collectionId}`,
    );
    expect(hiddenPublic.status).toBe(404);

    await alice.client.patch(`/api/v1/research/collections/${collectionId}`, {
      visibility: "PUBLIC",
    });
    const guest = new Client();
    const pub = await guest.get(
      `/api/v1/research/collections/public/${collectionId}`,
    );
    expect(pub.status, JSON.stringify(pub.body)).toBe(200);
    expect(pub.body.item.items[0].paper.title).toBe("Attention Is All You Need");
    // Metadata only: no library/annotation/notebook leakage.
    const serialized = JSON.stringify(pub.body);
    expect(serialized).not.toContain("lastPage");
    expect(serialized).not.toContain("annotation");
    expect(serialized).not.toContain("notebook");
  });

  it("reorder requires the exact item set", async () => {
    await alice.client.post(
      `/api/v1/research/collections/${collectionId}/items`,
      { paperId: natureId },
    );
    const bad = await alice.client.put(
      `/api/v1/research/collections/${collectionId}/items/reorder`,
      { paperIds: [attentionId] },
    );
    expect(bad.status).toBe(422);
    const ok = await alice.client.put(
      `/api/v1/research/collections/${collectionId}/items/reorder`,
      { paperIds: [natureId, attentionId] },
    );
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect(ok.body.item.items[0].paper.id).toBe(natureId);
  });
});

describe("documents, annotations, notebook (private workspace)", () => {
  let documentId = "";
  const pdfBytes = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n2 0 obj<</Type/Page>>endobj\n%%EOF\n",
    "latin1",
  );

  async function upload(client: Client, paperId: string, bytes: Buffer) {
    return fetch(`${API_BASE}/api/v1/research/papers/${paperId}/documents`, {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        Cookie: client.cookieHeader(),
        "Content-Type": "application/pdf",
        "x-file-name": "attention.pdf",
      },
      body: new Uint8Array(bytes),
    });
  }

  it("PDF upload validates signature; download is owner-only", async () => {
    const bad = await upload(alice.client, attentionId, Buffer.from("not a pdf"));
    expect(bad.status).toBe(422);
    const res = await upload(alice.client, attentionId, pdfBytes);
    expect(res.status).toBe(201);
    const body = (await res.json()) as { item: { id: string; version: number } };
    documentId = body.item.id;
    expect(body.item.version).toBeGreaterThanOrEqual(1);

    const meta = await bob.client.get(
      `/api/v1/research/documents/${documentId}`,
    );
    expect(meta.status).toBe(404);
    const foreignDownload = await fetch(
      `${API_BASE}/api/v1/research/documents/${documentId}/download`,
      { headers: { Cookie: bob.client.cookieHeader() } },
    );
    expect(foreignDownload.status).toBe(404);

    const download = await fetch(
      `${API_BASE}/api/v1/research/documents/${documentId}/download`,
      { headers: { Cookie: alice.client.cookieHeader() } },
    );
    expect(download.status).toBe(200);
    expect(download.headers.get("content-disposition")).toContain("attachment");
    expect(download.headers.get("x-content-type-options")).toBe("nosniff");
    const bytes = Buffer.from(await download.arrayBuffer());
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  });

  it("annotations are owner-only and searchable", async () => {
    const created = await alice.client.post(
      `/api/v1/research/papers/${attentionId}/annotations`,
      {
        page: 3,
        kind: "HIGHLIGHT",
        color: "yellow",
        selectedText: "scaled dot-product attention",
        comment: `integration note ${stamp}`,
        rects: [{ x: 0.1, y: 0.2, width: 0.4, height: 0.05 }],
        documentId,
      },
    );
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const annotationId = created.body.item.id;
    const bobList = await bob.client.get(
      `/api/v1/research/papers/${attentionId}/annotations`,
    );
    expect(bobList.body.items).toHaveLength(0);
    const foreignPatch = await bob.client.patch(
      `/api/v1/research/annotations/${annotationId}`,
      { comment: "hijack" },
    );
    expect(foreignPatch.status).toBe(404);
    const search = await alice.client.get(
      `/api/v1/research/annotations/search?q=integration%20note%20${stamp}`,
    );
    expect(search.body.items.length).toBeGreaterThanOrEqual(1);
    // Global search must never surface private annotation text.
    const global = await bob.client.get(
      `/api/v1/search?q=integration%20note%20${stamp}&type=research_paper`,
    );
    expect(JSON.stringify(global.body.results)).not.toContain("integration note");
  });

  it("notebook autosave revision conflict returns 409", async () => {
    const initial = await alice.client.get(
      `/api/v1/research/papers/${attentionId}/notebook`,
    );
    const revision = initial.body.item.revision as number;
    const saved = await alice.client.put(
      `/api/v1/research/papers/${attentionId}/notebook`,
      { markdown: `# Notes ${stamp}`, revision },
    );
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(saved.body.item.revision).toBe(revision + 1);
    const stale = await alice.client.put(
      `/api/v1/research/papers/${attentionId}/notebook`,
      { markdown: "stale overwrite", revision },
    );
    expect(stale.status).toBe(409);
    expect(stale.body.error).toBe("NOTEBOOK_REVISION_CONFLICT");
    const revisions = await alice.client.get(
      `/api/v1/research/papers/${attentionId}/notebook/revisions`,
    );
    expect(revisions.body.items.length).toBeGreaterThanOrEqual(1);
    // Bob's notebook is separate and empty.
    const bobNotebook = await bob.client.get(
      `/api/v1/research/papers/${attentionId}/notebook`,
    );
    expect(bobNotebook.body.item.markdown).toBe("");
  });
});

describe("citations, bibliography, related, topics", () => {
  it("citation styles + saved citation + bibliography formats", async () => {
    const apa = await alice.client.get(
      `/api/v1/research/papers/${natureId}/citation?style=apa`,
    );
    expect(apa.body.item.formatted).toContain("LeCun, Y.");
    expect(apa.body.item.formatted).toContain("10.1038/nature14539");
    const saved = await alice.client.post("/api/v1/research/citations", {
      paperId: natureId,
      style: "ieee",
    });
    expect([200, 201]).toContain(saved.status);

    for (const format of ["bibtex", "ris", "csl-json", "text", "markdown", "csv"]) {
      const res = await alice.client.post("/api/v1/research/bibliography", {
        paperIds: [attentionId, natureId],
        format,
        style: "apa",
      });
      expect(res.status, `${format}: ${JSON.stringify(res.body)}`).toBe(200);
      expect(res.body.count).toBe(2);
      expect(res.body.content.length).toBeGreaterThan(20);
    }
    const bib = await alice.client.post("/api/v1/research/bibliography", {
      paperIds: [natureId],
      format: "bibtex",
    });
    expect(bib.body.content).toContain("@article{lecun2015deep,");
    const csv = await alice.client.post("/api/v1/research/bibliography", {
      paperIds: [natureId],
      format: "csv",
    });
    expect(csv.body.content).toContain("10.1038/nature14539");
  });

  it("related papers and topic follow", async () => {
    const related = await alice.client.get(
      `/api/v1/research/papers/${attentionId}/related`,
    );
    expect(related.status).toBe(200);
    expect(related.body.items.length).toBeGreaterThanOrEqual(1);
    const topics = await alice.client.get("/api/v1/research/topics");
    expect(topics.body.items.length).toBeGreaterThanOrEqual(6);
    const slug = topics.body.items[0].slug as string;
    const follow = await alice.client.post(
      `/api/v1/research/topics/${slug}/follow`,
      {},
    );
    expect(follow.body.item.following).toBe(true);
    const unfollow = await alice.client.delete(
      `/api/v1/research/topics/${slug}/follow`,
    );
    expect(unfollow.body.item.following).toBe(false);
  });
});

describe("discussions, save-as-resource, report, analytics, search", () => {
  it("paper discussion reuses B12 threads, metadata only", async () => {
    const created = await alice.client.post(
      `/api/v1/research/papers/${attentionId}/discussion`,
      { body: `What does scaling by sqrt(d_k) buy us? (${stamp})` },
    );
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.item.researchPaperId).toBe(attentionId);
    const list = await bob.client.get(
      `/api/v1/research/papers/${attentionId}/discussions`,
    );
    expect(
      list.body.items.some(
        (t: { id: string }) => t.id === created.body.item.id,
      ),
    ).toBe(true);
  });

  it("save-as-resource reuses Resource + SavedResource", async () => {
    const res = await alice.client.post(
      `/api/v1/research/papers/${attentionId}/save-resource`,
      {},
    );
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(res.body.item.url).toContain("arxiv.org/abs/1706.03762");
    const db = prisma();
    const saved = await db.savedResource.findFirst({
      where: { userId: alice.userId, resourceId: res.body.item.resourceId },
    });
    expect(saved).toBeTruthy();
  });

  it("report reuses B10 ContentReport with research target", async () => {
    const res = await bob.client.post(
      `/api/v1/research/papers/${natureId}/report`,
      { reason: "copyright", description: "Metadata check please." },
    );
    expect([200, 201]).toContain(res.status);
    const db = prisma();
    const report = await db.contentReport.findFirst({
      where: { targetType: "research_paper", targetResearchPaperId: natureId },
    });
    expect(report).toBeTruthy();
  });

  it("analytics reflects private workspace; search finds papers", async () => {
    const analytics = await alice.client.get("/api/v1/research/me/analytics");
    expect(analytics.status).toBe(200);
    expect(analytics.body.item.libraryTotal).toBeGreaterThanOrEqual(1);
    expect(analytics.body.item.annotations).toBeGreaterThanOrEqual(1);

    const search = await bob.client.get(
      "/api/v1/search?q=Attention%20Is%20All%20You%20Need&type=research_paper",
    );
    expect(search.status, JSON.stringify(search.body)).toBe(200);
    expect(
      search.body.results.some(
        (r: { type: string; id: string }) =>
          r.type === "research_paper" && r.id === attentionId,
      ),
    ).toBe(true);
    expect(search.body.facets.types.research_paper).toBeGreaterThanOrEqual(1);
  });
});

describe("admin restriction + B14 institution wiring", () => {
  it("admin can restrict a paper; it leaves catalogue/search", async () => {
    const created = await alice.client.post("/api/v1/research/import/confirm", {
      paper: {
        title: `Restrictable Paper ${stamp}`,
        authors: [{ name: "Alice Example", orcid: null }],
        identifiers: [{ kind: "DOI", value: `10.5555/restrict.${stamp}` }],
        sourceProvider: "manual",
      },
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const paperId = created.body.item.id as string;
    const forbidden = await alice.client.patch(
      `/api/v1/admin/research/papers/${paperId}`,
      { status: "restricted", reason: "not an admin" },
    );
    expect(forbidden.status).toBe(403);
    const restricted = await admin.client.patch(
      `/api/v1/admin/research/papers/${paperId}`,
      { status: "restricted", reason: "Integration restriction test" },
    );
    expect(restricted.status, JSON.stringify(restricted.body)).toBe(200);
    expect(restricted.body.item.status).toBe("restricted");
    const detail = await bob.client.get(`/api/v1/research/papers/${paperId}`);
    expect(detail.status).toBe(404);
    const catalogue = await bob.client.get(
      `/api/v1/research/papers?q=Restrictable%20Paper%20${stamp}`,
    );
    expect(
      catalogue.body.items.some((p: { id: string }) => p.id === paperId),
    ).toBe(false);
  });

  it("institution research endpoint returns scoped collections", async () => {
    const created = await alice.client.post("/api/v1/institutions", {
      name: `Research Institute ${stamp}`,
      institutionType: "COLLEGE",
      capabilities: ["EDUCATIONAL_INSTITUTION", "RESEARCH_ORGANIZATION"],
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const orgId = created.body.item.id as string;

    const collection = await alice.client.post("/api/v1/research/collections", {
      title: `Institute Reading List ${stamp}`,
      scope: "INSTITUTION",
      organizationId: orgId,
      visibility: "PRIVATE",
    });
    expect(collection.status, JSON.stringify(collection.body)).toBe(201);
    await alice.client.post(
      `/api/v1/research/collections/${collection.body.item.id}/items`,
      { paperId: attentionId },
    );

    const research = await alice.client.get(
      `/api/v1/institutions/${orgId}/research`,
    );
    expect(research.status, JSON.stringify(research.body)).toBe(200);
    expect(research.body.item.available).toBe(true);
    expect(research.body.item.canManageResearch).toBe(true);
    expect(
      research.body.item.collections.some(
        (c: { id: string }) => c.id === collection.body.item.id,
      ),
    ).toBe(true);

    // Outsider: institution and collection are indistinguishable 404s.
    const outsiderResearch = await bob.client.get(
      `/api/v1/institutions/${orgId}/research`,
    );
    expect(outsiderResearch.status).toBe(404);
    const outsiderCollection = await bob.client.get(
      `/api/v1/research/collections/${collection.body.item.id}`,
    );
    expect(outsiderCollection.status).toBe(404);
    const outsiderCreate = await bob.client.post(
      "/api/v1/research/collections",
      {
        title: "Hijack attempt",
        scope: "INSTITUTION",
        organizationId: orgId,
      },
    );
    expect(outsiderCreate.status).toBe(404);
  });

  it("cohort collection readable by cohort member, not manageable", async () => {
    const db = prisma();
    const org = await db.organization.findUnique({
      where: { slug: "seed-northbridge-institute" },
      select: { id: true },
    });
    expect(org).toBeTruthy();
    const cohortCollection = await db.researchCollection.findUnique({
      where: { id: "seed-b13-collection-cohort" },
      select: { id: true, cohortId: true },
    });
    expect(cohortCollection?.cohortId).toBeTruthy();
    // Bob joins the seeded cohort as a student (direct roster setup).
    await db.organizationMember.upsert({
      where: {
        organizationId_userId: {
          organizationId: org!.id,
          userId: bob.userId,
        },
      },
      update: { status: "active" },
      create: {
        organizationId: org!.id,
        userId: bob.userId,
        role: "member",
        status: "active",
      },
    });
    await db.cohortMembership.upsert({
      where: {
        cohortId_userId: {
          cohortId: cohortCollection!.cohortId!,
          userId: bob.userId,
        },
      },
      update: { status: "ACTIVE", role: "STUDENT" },
      create: {
        cohortId: cohortCollection!.cohortId!,
        userId: bob.userId,
        role: "STUDENT",
        status: "ACTIVE",
      },
    });
    const read = await bob.client.get(
      `/api/v1/research/collections/${cohortCollection!.id}`,
    );
    expect(read.status, JSON.stringify(read.body)).toBe(200);
    expect(read.body.item.scope).toBe("COHORT");
    const research = await bob.client.get(
      `/api/v1/institutions/${org!.id}/research`,
    );
    expect(research.status, JSON.stringify(research.body)).toBe(200);
    expect(research.body.item.available).toBe(true);
    expect(
      research.body.item.collections.some(
        (c: { id: string }) => c.id === cohortCollection!.id,
      ),
    ).toBe(true);
    // Students cannot create scoped collections.
    const create = await bob.client.post("/api/v1/research/collections", {
      title: "Student scoped attempt",
      scope: "COHORT",
      organizationId: org!.id,
      cohortId: cohortCollection!.cohortId,
    });
    expect(create.status).toBe(403);
  });
});
