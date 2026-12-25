# B04 SEO Strategy

- P19 `/p/[handle]` server-renders the published DTO; `generateMetadata`
  emits title/description/canonical/Open Graph/Twitter + JSON-LD Person.
- Only public + published + unrestricted profiles are indexable.
  Unlisted/private/unpublished/not-found get `noindex` and no profile
  metadata. Old handles redirect to the current handle.
- `sitemap.ts` lists static pages + the API sitemap feed
  (`GET /api/v1/public/profiles`, cursor-paginated) — public published
  only. `robots.ts` disallows private/app areas and allows `/p/`;
  robots.txt is crawler guidance, NOT access control (API visibility +
  per-page noindex enforce privacy).
- Env: `NEXT_PUBLIC_SITE_URL` (canonical origin), `API_ORIGIN` (SSR fetch).
