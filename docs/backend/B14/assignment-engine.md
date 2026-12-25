# Assignment Engine

## Model
`AcademicAssignment` is a cohort-scoped academic task, distinct from B02 contribution tasks/submissions and B03 review assignments. Types: `ASSIGNMENT`, `QUIZ`, `PROJECT`, `LAB`, `PRESENTATION`, `OTHER`. Statuses: `DRAFT`, `PUBLISHED`, `CLOSED`, `ARCHIVED`. `QUIZ`/`PROJECT` linkage lives in a `resources` JSON reference — B14 runs **no code execution** and stores **no answer keys**; quiz taking itself remains the catalogue/quiz system.

## Endpoints
`GET/POST /cohorts/:cohortId/assignments`, `GET/PATCH /academic-assignments/:id`, `POST /academic-assignments/:id/publish`, `POST /academic-assignments/:id/close`. Writes require `institution.assignments.manage` in scope; students read published assignments for cohorts they belong to (`institution.assignments.read`).

## Window and late policy
Each assignment carries `opensAt`, `dueAt`, `closesAt`, and a late policy: `ACCEPT_LATE`, `REJECT_LATE`, or `ACCEPT_WITH_PENALTY` (institution default `ACCEPT_LATE`, overridable per assignment). The pure `submissionDecision` in `core.ts` decides every attempt: unpublished/not-yet-open → `ASSIGNMENT_NOT_OPEN`; past `closesAt` → `ASSIGNMENT_CLOSED`; late + `REJECT_LATE` → `LATE_SUBMISSION_REJECTED`; otherwise accepted with an `isLate` flag. Penalty application, where configured, is a grading decision recorded on the grade — the engine flags lateness, it does not silently dock points.

## Gradebook linkage
Assignments may belong to a `GradebookCategory` (weighted) or be uncategorized (implicit category, weight = max(0, 100 − named weights)). `maxPoints` is per assignment; points are stored as given (max 2 decimals enforced by route schema).
