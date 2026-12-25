# B04 Privacy Model

- Visibility: `public | unlisted | private` (profile + portfolio; effective
  = most restrictive). Item visibility: `public | private`.
- Restriction/ban overrides everything; restricted profiles resolve as
  not-found publicly and cannot publish.
- Unlisted ≠ private: anyone with the link can view; excluded from
  search/sitemap; `noindex`. Private/unpublished return distinct codes
  `PROFILE_PRIVATE` / `PROFILE_UNPUBLISHED` / `PROFILE_NOT_FOUND` with no
  content fields (handles are a public namespace; availability checks
  already reveal existence — documented rationale).
- Public DTO is an explicit allowlist: never private/draft/feedback/
  moderation fields, never serialized Prisma User. Contact email private
  unless `showContactEmail` opt-in; contact form works without exposing it.
- Cache: public published DTOs may cache briefly
  (`public, max-age=60, stale-while-revalidate=300`); unlisted/private use
  `no-store` + `X-Robots-Tag: noindex, nofollow`. Live eligibility checks
  mean revocation/privacy changes apply on the next request regardless of
  snapshot age; CDN purge on unpublish/restrict is a deployment task
  (documented limitation).
- Media: owner always; others only for published public/unlisted
  portfolios (resume additionally requires resumeVisibility=public).
