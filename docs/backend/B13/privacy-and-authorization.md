# B13 Research — Privacy & Authorization

## Privacy contract (non-negotiable)
- `ResearchPaper` is canonical shared **metadata**. Private workspace
  rows (library, documents, annotations, notebook, saved citations)
  are per-user and never returned to anyone else.
- Collections (personal or B14-scoped, public or member-visible)
  expose metadata only. Global search indexes published metadata
  only; document contents are never indexed.
- Restricted papers (`status: "restricted"`, admin action) vanish
  from catalogue, detail, search, collections and related for
  non-admins; the owner's library row still exists.
- Uploaded PDFs are owner-private, served only via the download
  endpoint with safe headers.

## Authorization
- Session cookie auth; anonymous users read public metadata only and
  are blocked from workspace writes (`requireFullAccount`).
- Owner-only resources answer 404 to everyone else (existence is not
  leaked): documents, annotations, notebook, private collections.
- Scoped collections: read by scope visibility (institution /
  department / cohort rules in library-and-collections.md); manage
  requires `institution.research.manage` in scope
  (`RESEARCH_COORDINATOR`; owner/admin via ALL). Students read cohort
  collections, scoped-create 403, non-members 404.
- Institution endpoint `GET /api/v1/institutions/:orgId/research`:
  institution/research readers and cohort members; outsiders get an
  indistinguishable 404. Returns `available: true`,
  `hasResearchCapability`, `canCoordinateResearch`,
  `canManageResearch`, visible collections (metadata-only items,
  restricted filtered), endpoint pointers.
- Admin correction/restriction: `PATCH /api/v1/admin/research/papers/:id`
  (legacy `PATCH /api/v1/papers/:id`) under B10
  `admin.content.remove`, reason required, audited.
