> Status 24 Dec 2026: Phase 1–3 core items implemented (B-01, B-02, B-03, B-10, B-13 mock, B-19 overflow check). Remaining: backend B-15/B-16/B-17, true split diff, worker sandbox, full tab content. See PROTOTYPE_V1_COMPLETION_REPORT.md.

# APTIVERSE — Prototype V1 Remaining Backlog

Generated 24 December 2026 from PROTOTYPE_V1_AUDIT.md. Estimates assume one
developer, existing design references, mock-first scope. Do not implement
until approved.

## Phase 1 — Critical blockers

| Task ID | Screen | Remaining Task | Priority | Dependencies | Estimated Effort | Affected Files | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| B-01 | All | Fix 2 lint errors | P1 | None | 0.5h | apps/api/src/modules/workspaces/routes.ts, apps/web/next-env.d.ts, eslint.config.mjs | `pnpm lint` exits 0 |
| B-02 | All | Fix Vitest/Playwright collision; replace stale e2e spec | P1 | None | 2h | tests/e2e/smoke.spec.ts, vitest config, playwright.config.ts | `pnpm test` and `pnpm test:e2e` pass |
| B-03 | All | Add lint+test to CI | P1 | B-01, B-02 | 0.5h | .github/workflows/ci.yml | CI runs typecheck, lint, test, build |

## Phase 2 — Missing UI implementation

| Task ID | Screen | Remaining Task | Priority | Dependencies | Estimated Effort | Affected Files | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| B-04 | P08 | Tab content: Explore Projects, My Contributions, Saved, My Reviews | P2 | None | 6h | features/open-source/board/ | Each tab renders distinct real content |
| B-05 | P09/P10/P11/P12 | Secondary tab content (Discussion, Artifacts, History, Provenance…) | P2 | None | 8h | features/open-source/task, submission, features/reviews, features/evidence | No tab renders duplicate main content |
| B-06 | P02 | Dashboard interactions: plan checkboxes, quick create, notifications | P2 | B-10 | 4h | features/dashboard/PersonalDashboard.tsx | Controls perform labelled actions |
| B-07 | P01 | Auth entry points + footer link targets | P2 | B-13 | 3h | features/landing/components/ | Sign-in/register open auth UI; no dead links |

## Phase 3 — Interactive functionality

| Task ID | Screen | Remaining Task | Priority | Dependencies | Estimated Effort | Affected Files | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| B-08 | P07 | Submit Resource drawer + Create/Add-to-Collection dialogs (RHF+Zod) | P2 | None | 6h | features/library/drawers, dialogs | Validated forms; resource appears in collection |
| B-09 | P09 | Submit Contribution drawer (PR reference, summary, artifacts) | P2 | B-10 | 5h | features/open-source/task/drawers | Submission creates timeline entry |
| B-10 | P08–P12 | Shared mock store (Zustand): claim→submission→review→evidence state | P1 | None | 6h | features/open-source, reviews, evidence, store/ | State survives navigation; journey updates end-to-end |
| B-11 | P11 | Submit Review dialog + criterion/feedback drawers; split-diff rendering | P2 | B-10 | 7h | features/reviews/revision/ | Decision submits with validation; split diff distinct |
| B-12 | P12 | Share/visibility/export dialogs with revocable link simulation | P3 | None | 5h | features/evidence/record/dialogs | Share link generated/revoked; visibility enforced in UI |
| B-13 | All | Simulated auth: learner/reviewer account switcher, clearly labelled; or activate Better Auth | P1 | DB for real auth | 4h mock / 12h real | components/layout/AppShell.tsx, apps/api/src/lib/auth.ts | Reviewer-only actions gated; self-review prevented |
| B-14 | All | Global search, command palette, notifications popover, AI tutor drawer shell | P3 | None | 8h | components/layout/ | Keyboard-openable; Escape closes; focus managed |

## Phase 4 — Mock data and integration

| Task ID | Screen | Remaining Task | Priority | Dependencies | Estimated Effort | Affected Files | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| B-15 | P03/P05/P06/P07 | Wire frontend to implemented API (resources, paths, notes, progress) via TanStack Query + single-origin paths | P1 | API running | 8h | lib/api-client.ts, feature hooks | Data loads from API; loading/error states shown |
| B-16 | Backend | Prisma migrations + seed; generate client | P1 | Normal network, Postgres | 4h | apps/api/prisma/ | `prisma migrate dev` + seed succeed; API uses DB |
| B-17 | Backend | Implement tasks/submissions/revisions/evidence endpoints + state machine | P2 | B-16 | 16h | apps/api/src/modules/{tasks,submissions,revisions,evidence,claims} | Journey endpoints return real data, no 501 in journey |
| B-18 | P05/P02/P04 | Lesson completion → progress propagation | P2 | B-10 or B-15 | 3h | features/learning, dashboard | Completing lesson updates roadmap + dashboard |

## Phase 5 — Responsive design

| Task ID | Screen | Remaining Task | Priority | Dependencies | Estimated Effort | Affected Files | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| B-19 | All | Visual responsive verification 360/390/768/1024/1440/1920 with screenshots; fix defects | P1 | Browser access | 6h | All P01–P12 | No overflow/overlap at any width; evidence captured |
| B-20 | P06 | Mobile pane switcher (Notebooks/Notes/Editor) | P2 | B-19 | 4h | features/workspace/notes/ | One pane visible on mobile with switcher |
| B-21 | P05/P11 | Collapsible curriculum rail / file panel on mobile | P2 | B-19 | 4h | features/learning/lesson, features/reviews | Panels collapse; content reachable |

## Phase 6 — Quality assurance

| Task ID | Screen | Remaining Task | Priority | Dependencies | Estimated Effort | Affected Files | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| B-22 | All | Accessibility pass: drawer focus trap + Escape, tab/stepper ARIA, contrast | P2 | B-08 | 5h | components, drawers | Keyboard-only journey completable |
| B-23 | All | Unit tests: decision gating, clamping, filters, revision conflict | P2 | B-02 | 6h | tests/, features | Meaningful coverage of logic, CI green |
| B-24 | All | Split oversized page components toward specified trees; remove scaffold placeholders in P01–P12 scope | P3 | None | 10h | features/* | No page component >250 lines; no return-null in scope |
| B-25 | All | Loading skeletons + error states for API-backed views | P3 | B-15 | 4h | features/* | Skeleton/error UI on slow/failed loads |

Total estimated remaining effort: ~125 hours (mock-complete prototype
≈ 55h excluding B-16/B-17 backend depth; connected beta ≈ full total).
