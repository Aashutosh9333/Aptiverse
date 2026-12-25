# B04 Handle Strategy

- Normalized lowercase, stored normalized; DB unique = case-insensitive
  uniqueness and concurrent-claim backstop (loser gets 409, verified by
  integration race test).
- Rules: 3–30 chars, start with a letter, lowercase letters/numbers/
  hyphens, no trailing/consecutive hyphens.
- Reserved list blocks route/system/impersonation names (admin, api,
  aptiverse, auth, support, settings, login, search, projects, jobs, hire,
  reviews, evidence, learn, workspace, me, public, private, unpublished,
  not-found, portfolio, profile, p, u, demo, official, team, moderator,
  system, …) — including the old P19 magic state handles.
- Endpoints: `GET /profiles/handle-availability` (rate-limited),
  `PATCH /me/handle`, `GET /profiles/:handle`, public reads under
  `/public/profiles/:handle`.
- Rename: old handle 308-redirects to the current handle and is reserved
  against other users for 365 days (`HandleHistory.reservedUntil`) to
  prevent impersonation. Reclaiming your own old handle clears its
  redirect row.
