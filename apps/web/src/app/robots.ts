import type { MetadataRoute } from "next";

// robots.txt guides crawlers only — it is NOT an access control. Private
// and unlisted portfolios are protected by API authorization/visibility
// and per-page noindex metadata, never by this file.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.WEB_ORIGIN ??
  "http://localhost:3000"
).replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/p/"],
        // B18: every authenticated/app surface; indexable exceptions are
        // /, /projects, /search, /community(+published threads), /info/*
        // published pages and public /p/* profiles (per-page metadata).
        disallow: [
          "/api/",
          "/home",
          "/learn/",
          "/library",
          "/progress",
          "/practice/",
          "/career",
          "/evidence/",
          "/submissions/",
          "/tasks/",
          "/open-source",
          "/jobs/",
          "/institutions/",
          "/portfolio",
          "/workspace",
          "/settings",
          "/inbox",
          "/reviews",
          "/applications",
          "/hire/",
          "/admin/",
          "/studio/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
