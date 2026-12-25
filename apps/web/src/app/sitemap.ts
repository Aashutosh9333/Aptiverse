import type { MetadataRoute } from "next";

// B04 sitemap: static public pages + ONLY public, published, unrestricted
// profiles (the API feed enforces eligibility; unlisted/private/unpublished
// profiles never appear). Paginated via the API cursor.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.WEB_ORIGIN ??
  "http://localhost:3000"
).replace(/\/$/, "");
const API_ORIGIN = (process.env.API_ORIGIN ?? "http://localhost:4000").replace(
  /\/$/,
  "",
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/projects`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/search`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/community`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/info/help`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/info/knowledge-base`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/info/faq`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/info/policies`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/info/status`, changeFrequency: "daily", priority: 0.5 },
  ];
  // B11: only PUBLISHED help articles/categories and currently effective
  // policies (API enforces); drafts, tickets and notes never appear.
  try {
    const [articlesRes, categoriesRes, policiesRes] = await Promise.all([
      fetch(`${API_ORIGIN}/api/v1/help/articles?limit=50`, { next: { revalidate: 300 } }),
      fetch(`${API_ORIGIN}/api/v1/help/categories`, { next: { revalidate: 300 } }),
      fetch(`${API_ORIGIN}/api/v1/policies`, { next: { revalidate: 300 } }),
    ]);
    if (articlesRes.ok) {
      const body = (await articlesRes.json()) as { items: { slug: string; updatedAt: string }[] };
      for (const item of body.items) {
        entries.push({
          url: `${SITE_URL}/info/${item.slug}`,
          lastModified: new Date(item.updatedAt),
          changeFrequency: "monthly", priority: 0.6,
        });
      }
    }
    if (categoriesRes.ok) {
      const body = (await categoriesRes.json()) as { items: { slug: string }[] };
      for (const item of body.items) {
        entries.push({ url: `${SITE_URL}/info/${item.slug}`, changeFrequency: "weekly", priority: 0.5 });
      }
    }
    if (policiesRes.ok) {
      const body = (await policiesRes.json()) as { items: { slug: string }[] };
      for (const item of body.items) {
        entries.push({ url: `${SITE_URL}/info/${item.slug}`, changeFrequency: "monthly", priority: 0.5 });
      }
    }
  } catch {
    // Static + profile entries still serve when the API is unreachable.
  }
  // B12: only published community threads (the feed endpoint enforces
  // visibility; drafts/removed/restricted never appear).
  try {
    let cursor: string | null = null;
    for (let page = 0; page < 10; page += 1) {
      const url = new URL(`${API_ORIGIN}/api/v1/community/feed`);
      url.searchParams.set("tab", "latest");
      url.searchParams.set("limit", "50");
      if (cursor) url.searchParams.set("cursor", cursor);
      const res = await fetch(url, { next: { revalidate: 300 } });
      if (!res.ok) break;
      const body = (await res.json()) as {
        threads: { slug: string; status?: string; lastActivityAt?: string | null; createdAt?: string }[];
        nextCursor: string | null;
      };
      for (const thread of body.threads) {
        if (thread.status && ["draft", "removed", "archived", "restricted", "private"].includes(thread.status)) continue;
        entries.push({
          url: `${SITE_URL}/community/${thread.slug}`,
          lastModified: new Date(thread.lastActivityAt ?? thread.createdAt ?? Date.now()),
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
      cursor = body.nextCursor;
      if (!cursor) break;
    }
  } catch {
    // Sitemap still serves other entries when the API is unreachable.
  }
  try {
    let cursor: string | null = null;
    for (let page = 0; page < 20; page += 1) {
      const url = new URL(`${API_ORIGIN}/api/v1/public/profiles`);
      url.searchParams.set("limit", "500");
      if (cursor) url.searchParams.set("cursor", cursor);
      const res = await fetch(url, { next: { revalidate: 300 } });
      if (!res.ok) break;
      const body = (await res.json()) as {
        items: { handle: string; updatedAt: string }[];
        meta: { nextCursor: string | null };
      };
      for (const item of body.items) {
        entries.push({
          url: `${SITE_URL}/p/${item.handle}`,
          lastModified: new Date(item.updatedAt),
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
      cursor = body.meta.nextCursor;
      if (!cursor) break;
    }
  } catch {
    // Sitemap still serves static entries when the API is unreachable.
  }
  // B18: article/category/policy feeds can emit the same /info/<slug>;
  // keep the first (most specific) entry per URL.
  const seen = new Set<string>();
  return entries.filter((e) => (seen.has(e.url) ? false : (seen.add(e.url), true)));
}
