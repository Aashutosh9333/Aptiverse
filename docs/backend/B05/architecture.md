# B05 Architecture

Modules (B00 standard: route → middleware → thin handler → core rules →
Prisma): `organizations/routes.ts`, `jobs/routes.ts` + `jobs/core.ts`
(shared domain: DTOs, lifecycles, matching, screening validation,
notifications/activity, signed document tokens), `applications/routes.ts`.
PostgreSQL is authoritative; frontend TanStack Query + URL state;
guest saved jobs device-local labelled.

## B06 contract (recruiter, P23–P25)
B06 MUST reuse: Organization/OrganizationMember roles
(owner/admin/recruiter/viewer), Job publication lifecycle +
JobStatusHistory, screening questions (draft-only authoring),
JobApplication + status machine + ApplicationStatusHistory
(candidateNote vs internalNote), ApplicationSnapshot, documents
(org-member signed download for submitted only), evidence selections,
ApplicationInterview, notifications (dedupe keys), analytics.
Foundation endpoints already live: org job management/publication,
`POST /organizations/:id/applications/:applicationId/transition`,
`POST .../interviews`. B06 adds candidate pipeline/list/detail UI,
assessments/offers, team invites, moderation — on these models, no
competing store, no unrestricted candidate browsing: drafts are never
org-visible, private candidate data only via submitted snapshot.
B14 institutions layer policy/verification on Organization; org roles
never grant platform/institution permissions.

> **B06 update (24 Dec 2026):** B06 Recruitment/Hiring/ATS is implemented on
> these same models (103 models total). The B05 organization transition and
> interview-scheduling foundation now run through B06 pipeline gates and
> the interviews module. See `docs/backend/B06/completion-report.md`.
