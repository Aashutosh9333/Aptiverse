# B01.01 — P13/P14 Frontend ↔ Backend Mapping (audit, 24 Dec 2026)

Baseline audited before implementation. B00 conventions apply
(`docs/backend/B00/module-development-standard.md`): typed errors with
backward-compatible `{error: CODE}`, rate limiting, request IDs, Zod env,
isolated test-DB guard, OpenAPI in the same change.

## P13 `/search` (`features/search`, 486 LOC)

| UI element | Baseline source | B01 source |
|---|---|---|
| Query input, Ctrl+K | local state, default `"React"` + tech filter React | URL `?q=` synced, debounce 300 ms, TanStack Query + AbortSignal |
| Suggested chips | hard-coded `SUGGESTIONS` | `GET /search/suggestions` (prefix titles + own history + trending); empty state = no chips |
| Tabs + counts | sample totals (128/12/36/18/24/14/16/8) | real facet counts from `GET /search` response `facets.types`; Projects/Jobs tabs labelled "Soon" (no backend entity yet) |
| Filters (kind/level/tech/source/date/personal) | local `filterResults` over sample index | server filters; tech/level/source options from `GET /search/categories` (real distinct values) |
| Results (12 sample rows r1–r12) | `search.mock.ts` SEARCH_INDEX + store notes | PG FTS over LearningPath (non-draft), Topic (live), Resource (curated), ContributionTask (available), own Note (authenticated only) |
| Sort Relevance/Title/Newest, grid/list, pagination | local | server sort + page/limit; grid/list stays UI state |
| Save/bookmark toggle | local array | local UI list (labelled) + real `POST /resources/:id/save` for resources when signed in; server `personal.saved` flag drives initial state |
| Preview drawer | sample fields | same fields from discriminated API result; valid `href` per type |
| Save Alert dialog | local, labelled prototype | unchanged local-only, labelled "alerts backend coming later" (out of B01 scope) |
| History / trending | absent | new: history chips (auth = server, guest = localStorage), trending chips (aggregate, threshold) |

Mock removed: `data/search.mock.ts` (index, tabs sample counts, suggestions,
filter option lists), `utils/filterResults.ts`. Kept: highlight util,
components' visual design/tokens.

Searchable real entities only. No Project/Job/PublicProfile tables exist yet,
so those types are **future extension points** (see architecture.md
"Registering a future searchable type"), never fabricated rows. Private data:
notes are owner-scoped in SQL; personal filters require auth (401 for guest);
counts never include other users' notes.

## P14 `/progress` (`features/learning/progress`, 783 LOC)

| UI element | Baseline source | B01 source |
|---|---|---|
| Header range select | local, unused | drives `days` param (7/30/90/365) on analytics queries |
| liveLine | "Sample analytics · live: …" store counts | real overview counts; guest = sign-in state, no sample |
| Metrics (42h30m, 48/120, 3 paths, 12-day streak) | `SAMPLE_METRICS` | `GET /analytics/me/overview`; learning time explicit "Not tracked yet" (no measured sessions exist) |
| Activity chart (hours bars, 2h goal line) | WEEK/WEEKLY/MONTHLY mock hours | real activity **counts** per day/week/month from `LearningActivity`; relabelled, no invented hours |
| Weekly goal ring (17/20h) | mock WEEK | nearest active goal progress from `/goals` (server-computed); empty state when none |
| Path cards (3 sample, fake %) | `PATHS` mock | `GET /analytics/me/courses` (enrolled paths, real done/total, next topic) |
| Heatmap (deterministic fake grid, hard-coded 86/21/12/186h) | formula + literals | real daily counts, 364 days, tz-aware streak from `/analytics/me/streak` |
| Skills table (fake %/topics) | `SKILLS` mock | `GET /analytics/me/skills`: exposure (claimed/submitted task skills + saved resource tags) vs verified (evidence-backed); % = task-skill coverage with real denominator, labelled |
| Goals (3 sample, local CRUD) | `INITIAL_GOALS` | `/api/v1/goals` CRUD, server progress; dialog gains metric select (lessons/activities/quizzes/contributions/learning-time) |
| Milestones | `MILESTONES` mock | deterministic achievements (`/analytics/me/achievements`), earned only |
| Recent activity | `ACTIVITY` mock | `GET /analytics/me/activity` recent items |
| Next steps (fake streak text) | `NEXT_STEPS` mock | derived: next incomplete topic per enrolled path; empty state otherwise |
| Export CSV | sample rows, labelled sample | real overview/courses/skills/goals/activity rows |
| Drawers | sample fields | same layout, real fields; activity drawer shows type/entity/time |

Mock removed: `data/progress.mock.ts` entirely. No silent sample fallback:
guest sees sign-in CTA; signed-in API failure shows error + retry.

## Existing models reused (24, B00)

LearningPath/Topic (path=course, topic=lesson; module = grouping),
Resource (+tags), ContributionTask (+skills), Note (private), Enrollment,
TopicProgress, QuizAttempt, SavedResource, ResourceSubmission, TaskClaim,
Submission/SubmissionRevision/ReviewFeedback, SkillEvidence, Notification.
Dashboard endpoint (`GET /dashboard`) counts are reused by analytics overview
(same queries, documented) rather than duplicated logic diverging.

## New models (only what P13/P14 require)

SearchHistory, SearchEventDaily (aggregate), LearningActivity,
LearningGoal, UserAchievement. **Not** added: UserSkillProgress (derivable
from tasks/evidence/tags), SavedSearch/alert (dialog stays local-labelled),
learning-time sessions (no measured duration source exists — explicit
unavailable instead of estimates). See database-design.md.
