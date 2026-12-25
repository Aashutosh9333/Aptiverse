# B02.01 — P15/P16 Frontend ↔ Backend Mapping (audit, 24 Dec 2026)

Baseline audited before implementation. B00 conventions apply
(`docs/backend/B00/module-development-standard.md`): Route → middleware →
thin handler → service → Prisma, typed errors `{error: CODE}`, Zod bounds,
ownership-scoped queries, transactions for multi-write invariants, unique
constraints as race backstop (P2002 → 409), OpenAPI + api-reference in the
same change, integration tests with unique data on the guarded test DB.
B01 state: 29 models, search FTS registry in `modules/search/service.ts`
(`SEARCHABLE_TYPES`), `LearningActivity` server-generated + idempotent,
OpenAPI 53 paths, unit 36 / integration 45 / e2e 9.

## P15 `/projects` (`features/projects/catalogue`, ~1,100 LOC)

| UI element | Baseline source | B02 source |
|---|---|---|
| Header + Create Personal Project | local dialog, adds in-memory project | `POST /projects/personal` (auth; private project + enrollment in one transaction); guest sees sign-in prompt, never a fake create |
| Overview metrics (64 / active / 2 / 1) | `TOTAL_PROJECTS=64` + literals | real: catalogue total from `GET /projects` meta; active/completed/verified from `GET /users/me/projects` (guest: `—` + sign-in note, no invented counts) |
| Continue Building (2 sample cards, 6/10, 2/5) | `ACTIVE_PROJECTS` mock | own active enrollments with server progress (required tasks done/total, current milestone, last activity); empty state when none |
| Tabs All(64)/Recommended/Guided/Independent/My(3)/Saved(8)/Completed(2) | hard-coded counts, local filter | server `tab` filter + real counts in list response `counts`; My/Saved/Completed need auth (guest: sign-in state in grid) |
| Search, category chips, difficulty/technology selects, sort, grid/list | local filter over 9 sample rows | server `q/category/level/tech/sort/page/limit` (TanStack Query, debounce); category/tech options from `GET /projects/categories` facets; grid/list stays UI state |
| Project cards (cat, level, tech, hours, milestones, mode, Review available) | `PROJECTS` mock (9 rows claiming 64) | published `Project` rows seeded from the same 9 (reference content, stable slug ids); hours = estimated range; milestone count = real relation count |
| Recommended badge | `recommended: true` literal on 1 row | deterministic recommendation score + transparent `reasons[]` (tech overlap with enrolled/saved, level fit, featured); labelled rule-based, no AI |
| Save/bookmark toggle | local `useState` array | signed-in: `POST/DELETE /projects/:id/save` + `GET /users/me/saved-projects`; guest: Zustand-persisted local list, labelled "saved on this device" |
| Preview drawer (prerequisites, review, journey) | sample fields + `checkProjectPrerequisites` stub | `GET /projects/:id` detail: skills, prerequisite skills, milestones summary, resources, viewer state (saved/enrolled/progress) |
| Start Project dialog | local `started` array | `POST /projects/:id/enroll` (duplicate-safe, initial task-progress rows, activity); then link to `/projects/:slug` workspace |
| Archive (Continue Building ⋯) | removes from local list | `PATCH /users/me/projects/:id {status:"archived"}`; progress kept, restore via re-enroll/PATCH active |
| Pagination (fake 1-2-3, "sample catalogue") | literals | real page/limit meta from server |

Mock removed: `data/projects.mock.ts`, `data/catalogue.mock.ts` (page
fixture), local filter logic in `useProjectFilters` (UI state only now),
sample accessors in `services/projects.api.ts`. Kept: all components,
tokens, responsive/dark classes; constants (tab labels, sort labels) move
to `data/catalogue.constants.ts` (no data rows).

## P16 `/projects/[projectId]` (`features/projects/workspace`, ~1,400 LOC)

Baseline ignores the route param entirely: every id renders the same
sample "task-platform" workspace (6/10 milestones, 14h25m recorded time,
`alexmorgan/task-management-platform` repo, 2/6 current tasks, 4/8 checks).

| UI element | Baseline source | B02 source |
|---|---|---|
| Header (PRJ-001, category, level, kind, status, tech) | `PROJECT_META` mock | real project + enrollment status; guest/not-enrolled = public preview banner + Start/sign-in CTA, progress 0 (never sample progress) |
| Progress metrics (60%, 6/10, 14h25m, checks 4/8) | computed from mock | server progress: required-task %, milestones completed/total, estimated hours (recorded time explicit "not tracked" — no measured sessions, B01 rule), readiness checks passed/total |
| Current milestone card + task checklist (2/6) | `INITIAL_TASKS` local toggle | real milestone tasks + own `ProjectTaskProgress`; toggle = `PATCH …/tasks/:taskId`, invalidation refetches workspace; locked while submission under review/verified |
| Roadmap timeline (10 milestones) | `MILESTONES` mock | seeded milestones with per-milestone required done/total + derived status (completed/in-progress/pending) |
| Requirements tab | literal lists | project `functionalRequirements`/`nonFunctionalRequirements` (seeded reference / personal template) |
| Architecture tab (layers/facts, ADR dialog) | literals, "(sample)" toast | project `architecture` JSON (seeded) + own architecture-decision workspace items persisted |
| Repository tab/card (commits/branches/PRs/sync) | invented GitHub stats | own connected repository URL/branch only; stats explicit unavailable (no GitHub integration — never fabricated); connect/disconnect persisted, URL validated |
| Notes tab/card | local list | own workspace items `kind=note` (title + optional body), persisted, owner-scoped |
| Testing tab (2 cases, "Not run") | local list | workspace items `kind=test_case` with status not_run/passed/failed toggle, persisted |
| Deliverables tab | local list | workspace items `kind=deliverable` (name/URL validated), persisted |
| Reviews tab + feedback drawer | "No review submitted yet (sample)" | real submission state: eligibility, revisions timeline, reviewer feedback (existing `ReviewFeedback`), decision, evidence link when verified |
| Submission readiness card (8 checks) | `CHECKS` literals 4/8 | server-computed checks (requirements, repository, architecture, mandatory milestones, tests passed, README, deployment/alternative, summary); 100% tasks ≠ verified evidence, shown separately |
| Submit dialog ("Prepare Submission" toast) | local message | real revision form (repository/deployment/README URLs + summary) → `POST …/submission/revisions`; eligibility enforced server-side (422 with missing checks) |
| Activity timeline | `ACTIVITY` literals | own `LearningActivity` project events + revision/feedback timeline, newest first |
| Resources card | literal 4 rows | `ProjectResource` rows (linked to existing `Resource` where applicable) |
| Settings drawer / archive | local toast | real enrollment status PATCH; archive keeps progress, restore supported |
| Add Task dialog | local checklist append | custom workspace item `kind=custom_task` (personal, excluded from required progress, labelled) |
| Technical hint | literal | deterministic rule-based coach suggestion, labelled "simulation — not AI" |

Mock removed: `data/workspace.mock.ts` and every `getSample*` accessor.
Kept: tabs/drawers/dialogs layout and tokens; dialog forms gain the real
fields the API needs (submit URLs/summary) in the same visual style.

## Existing models reused (29, B01) — justified

- `Submission` / `SubmissionRevision` / `ReviewFeedback` / `SkillEvidence`:
  the review/evidence engine. B02 does **not** build a competing engine:
  `Submission` gains a nullable unique `projectEnrollmentId` (exactly one of
  `taskId` / `projectEnrollmentId`, DB check), `SubmissionRevision` gains
  nullable repository/deployment/README URLs (`prUrl` nullable), and
  `SkillEvidence` gains nullable `projectId` (`taskId` nullable). The
  existing reviewer decision endpoint stays the single decision path; a
  projects-side adapter (`modules/projects/review-adapter.ts`) owns
  eligibility/revision creation and the decision side-effects boundary that
  B03 will unify. Self-review ban, criteria gate, evidence-exactly-once
  (unique `submissionId` + upsert) all carry over unchanged.
- `LearningActivity`: project events (enrolled/task/milestone/submitted/
  review-decision/verified) recorded transactionally + idempotently; feeds
  B01 analytics/achievements. No separate ProjectActivity table.
- `Notification`: review decision + verification notices (existing table).
- `Resource`: project resources link to curated resources where they exist.
- `User`: project owner (personal projects), enrollment/saved ownership.
- Not reused: `Enrollment` (learning-path specific, `pathId` FK) and
  `SavedResource`/`SavedTask` (resource/task FKs) — project equivalents are
  new tables rather than overloading FKs; `Note` stays the general workspace
  notebook (project notes are enrollment-scoped items, linkable later).

## New models (B02)

`Project`, `Technology`, `Skill`, `ProjectTechnology`, `ProjectSkill`,
`ProjectMilestone`, `ProjectTask`, `ProjectResource`, `ProjectEnrollment`,
`SavedProject`, `ProjectTaskProgress`, `ProjectWorkspaceItem` (+12 → 41).
Enums are free-string columns + API Zod + DB check constraints (B01 style):
project status/level/mode/visibility, enrollment status, task-progress
status, workspace-item kind/status, skill kind. Uniques: project slug,
technology/skill slug, enrollment (user,project), saved (user,project),
progress (enrollment,task), milestone (project,position), task
(milestone,position), revision (submission,n) [existing], evidence
(submission) [existing]. FTS: generated tsvector + GIN on `Project`,
registered in B01 search as type `project` (published only).
