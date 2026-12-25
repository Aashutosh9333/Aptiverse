# B18 Phase 17 — SEO (eligible surfaces only)

## Already in place (verified)
Sitemap with eligibility-gated feeds (public profiles, published help/
policies, published community threads; drafts/private excluded),
robots.txt, per-page canonical/OG/noindex for community, thread, info,
public portfolio (+ Person JSON-LD only for published profiles).

## Fixed in part 3
- Root metadata: `metadataBase` (absolute canonical/OG), title template,
  OG + Twitter cards, canonical `/`, viewport + theme-color.
  Existing suffixed titles de-duplicated (no "X | Aptiverse | Aptiverse").
- **Private app surfaces were indexable by inheritance.** `(app)` layout
  now defaults `noindex, nofollow`; indexable exceptions opt in
  explicitly: `/community`, `/community/[threadId]` (published only),
  and newly `/projects` + `/search` (already in sitemap, previously had
  no metadata/canonical at all).
- robots.txt disallow expanded to every authenticated surface (home,
  learn, library, progress, practice, career, evidence, submissions,
  tasks, open-source, jobs, institutions + previous list). Verified
  served output; robots remains guidance, API auth is the control.
- Sitemap de-duplicated by URL (article/category/policy slug collisions).
- 404 page `noindex`. Verified in rendered DOM: `/` index+canonical,
  `/home`+`/settings` noindex, `/projects`/`/search`/`/community`/
  `/info/help` index with canonical, unavailable `/p/*` noindex.

## Structured data
Only where eligible: Person (published public portfolio, existing).
No Organization/WebSite JSON-LD added — needs real org details/URL at
deploy; adding placeholder schema would be fabrication. Add at launch
with the real domain (also set `NEXT_PUBLIC_SITE_URL`; sitemap/robots
currently fall back to localhost in this sandbox).

## Open
OG image (none exists — social cards are text-only), `/learn` catalogue
indexability decision (currently noindex+disallowed, consistent),
hreflang (single-language today).
