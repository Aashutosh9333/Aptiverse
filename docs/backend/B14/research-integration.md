# Research Integration — Wired to B13

## Status
**Wired.** B13 (migration `20261229000000_b13_research`) built the
research backend; the B14 gate (`available:false, reason:"B13_NOT_BUILT"`)
is superseded. This document is the wired contract.

## Model
Institution research collections are B13 `ResearchCollection` rows with
`scope` ∈ `INSTITUTION | DEPARTMENT | COHORT` (+ `organizationId`,
`departmentId`, `cohortId`; a DB CHECK enforces the exact reference
combination). Items are canonical `ResearchPaper` metadata only — a
scoped collection never exposes any member's private library,
annotations, notebooks, or uploaded documents.

## Endpoint
`GET /api/v1/institutions/:orgId/research`
- Auth required. Caller must be an institution-scope reader
  (`institution.read`), a research reader
  (`institution.research.read`), or a cohort member of the institution
  (students). Outsiders get an indistinguishable 404.
- Returns `available: true`, `hasResearchCapability`
  (`RESEARCH_ORGANIZATION` capability), `canCoordinateResearch`
  (`institution.research.read`), `canManageResearch`
  (`institution.research.manage`), the scoped collections visible to
  the caller (with metadata-only items; restricted papers filtered),
  and endpoint pointers (`collections`, `papers`, `discover`).

Visibility of a PRIVATE scoped collection:
- INSTITUTION scope: `institution.research.read` or `institution.read`.
- DEPARTMENT scope: the same permission scoped to that department.
- COHORT scope: cohort membership, or scoped research/institution read.
- PUBLIC collections are readable by anyone (metadata only).
- The collection owner always sees their own collections.

## Management
Create/update/delete scoped collections and their items through the B13
API (`POST/PATCH/DELETE /api/v1/research/collections[...]`, items
add/remove/reorder). Scoped management requires
`institution.research.manage` in that scope — granted to
`RESEARCH_COORDINATOR`; institution owner/admin hold it via ALL.
Students can read cohort collections but cannot create/manage scoped
collections (403); non-members cannot see them at all (404).

## Completion note
Verified by `tests/integration/b13-research.test.ts` (institution
collection created by owner, visible via this endpoint, outsider 404
on endpoint + collection + scoped create; seeded cohort collection
readable by a cohort student, student scoped-create 403) and the
updated B14 integration assertion (`available: true`).
