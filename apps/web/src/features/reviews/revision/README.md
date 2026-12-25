# P11 — Review a revision

Route: `/reviews/[revisionId]` (id = review request, review, or legacy
submission id) · Access: assigned reviewer edits; contributor/other
reviewers read-only; guest = labelled demo-mode workspace (local prototype
journey only, never real data).

B03: real workspace from `GET /api/v1/reviews/:id` — pinned rubric version,
private draft (`PATCH …/draft`, optimistic lock), criterion results
(`PUT …/criteria/:id`), draft feedback (`POST …/feedback`, published on
decision), decision (`POST …/decision`). Artifact/repository URLs are links
only, never fetched or executed; no invented diff/files. Decided reviews are
immutable with outcome/score/evidence link. Self-review and stale-revision
decisions are rejected by the server.

Structure: `RevisionReview.tsx` composition; `components/` panels +
`DemoRevisionReview`; `hooks/useRevisionReview.ts` server state/mutations;
`services/revision.api.ts`; `types/`, `utils/`.
