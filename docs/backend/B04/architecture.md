# B04 Architecture — Portfolio & Public Profile Engine

Modules (B00 standard: route → middleware → thin handler → service/core → Prisma):

- `apps/api/src/modules/profiles/` — `core.ts` (handle rules, visibility
  precedence, 3-level skill derivation, aggregation, provisioning),
  `http.ts` (typed errors/version assert), `routes.ts` (handles, profile,
  public reads, view/interaction/contact/report beacons).
- `apps/api/src/modules/portfolio/` — `routes.ts` (editor aggregate,
  sections, skills/projects/contributions/evidence showcase, publish
  lifecycle, analytics, contact inbox, media), `snapshot.ts` (snapshot
  build + public DTO with live eligibility filtering), `media.ts`
  (magic-byte validation, metadata stripping, storage adapter).
- `apps/api/src/modules/professional-records/routes.ts` — education /
  experience / certifications / social links / resume-data. Records are
  user-owned so B05 can reuse them without portfolio coupling.

Data flow: draft = normalized rows (editor aggregate). Publish freezes an
immutable JSON snapshot (`Portfolio.publishedSnapshot` +
`PortfolioPublication` history) in one transaction. Public reads serve the
snapshot DTO but re-check live eligibility on every request (evidence
revocation/privacy, item visibility/deletion, project/contribution status,
restriction/ban, skill derivation). Snapshots never override privacy.

Frontend: P18 editor + P19 public on TanStack Query (server state) +
Zustand (UI state only). P19 is server-rendered with metadata; client query
refreshes. No sample-data fallback anywhere; guests see labelled states.

Boundaries: no jobs/recruitment/employer access (B05), no moderation UI
(B06 consumes `PortfolioReport` + restriction flag), no paid features.
