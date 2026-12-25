# B05 Frontend–Backend Mapping (P20/P21/P22 audit)

Initial state: P20 Job Board, P21 Job Details/Wizard and P22 My
Applications were fully mock-driven (`jobs.mock.ts`, `job.mock.ts`,
`applications.mock.ts`, fabricated counts 248/32/46…, simulated recruiter
decisions/offers/interviews, local-only saved/drafts). API modules
`jobs`/`applications`/`organizations` were 501 stubs; no job models.

| Screen | Before | B05 real wiring |
|---|---|---|
| P20 `/jobs` | Mock list/tabs/counts, local saved | `GET /jobs` catalogue (search/filters/sort/pagination, URL-synced), tabs All/Recommended/Internships/Entry/Remote/Saved, `GET /jobs/filters`, recommendations with reasons, saved persisted (guest device-local labelled), job alerts |
| P21 `/jobs/:jobId` | Mock job, demo states by magic id, fake wizard | `GET /jobs/:id` DTO + screening questions, `GET /jobs/:id/match` breakdown/gaps, related jobs, private draft create/resume, document upload, explicit evidence/project selection, screening answers, consent + submit; closed/expired/paused/duplicate/external/missing/unauthorized/network states explicit |
| P22 `/applications` | Mock records/metrics/interviews/offers | `GET /me/applications` tabs/search/sort/pagination, summary + analytics (response rate, 12-week), detail + candidate timeline, withdraw/discard, interviews + reschedule request, external tracking labelled self-reported |
| P13 search | Jobs tab "Soon" | `job` search type (published, unexpired only) + Jobs tab live |
| P23–P25 (B06) | Hiring mock screens | Untouched; B05 provides org membership, job/publication, application transitions, snapshots, documents, evidence selections, interviews, notifications on the same models (see architecture.md B06 contract) |

Mock removal: all three mock data files and their orphaned mock
component trees deleted; entry components rewired to TanStack Query.
No silent sample fallback: guest/401/error/empty states are explicit.
Layout/tokens/responsive/dark preserved (max-w 1280, surface cards,
split-pane board, sticky preview/aside).
