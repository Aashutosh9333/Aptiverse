# B08 Privacy Model
Backend-enforced, not CSS: profile/portfolio visibility (B04 rows),
activity/learning visibility, location/email masking in the public DTO
(live, so published snapshots cannot leak after opt-out), search
discoverability (search SQL + suggestions + sitemap feed exclude
`searchDiscoverable=false` and non-active lifecycle), recruiter
discoverability (default off), evidence default visibility (private),
allowContact. Defaults are private/restricted; email hidden. Private =
404 on public page; unlisted = link-only + noindex/no-store. Public DTO
shared-cache TTL ≤60s; origin reads are immediate. Evidence ownership is
never falsified by visibility changes.
