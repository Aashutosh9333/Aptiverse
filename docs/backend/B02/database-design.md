# B02 Database Design

Migration: `apps/api/prisma/migrations/20261224200000_b02_projects_workspace`
(additive/non-destructive). Models 29 → 41 (+12). Full ER:
`docs/database/er-diagram.md` (B02 section); fields:
`docs/database/data-dictionary.md` (B02 section).

## New models

`Project`, `Technology`, `ProjectTechnology`, `Skill`, `ProjectSkill`,
`ProjectMilestone`, `ProjectTask`, `ProjectResource`, `ProjectEnrollment`,
`SavedProject`, `ProjectTaskProgress`, `ProjectWorkspaceItem`.

Reuse decisions (justified, not duplicated):
- `Submission`/`SubmissionRevision`/`ReviewFeedback`/`SkillEvidence` reused
  for project review — no competing engine (B03 unifies next).
- `LearningActivity`/`Notification`/`Resource`/`User` reused.
- Existing `Enrollment` is learning-path-specific and
  `SavedResource`/`SavedTask` carry resource/task FKs, so project
  enrollment/saved are new tables. `Note` stays the general notebook;
  project notes are enrollment-scoped workspace items.

## Invariants in DB (not just app code)

- Unique: `Project.slug`, `Technology.slug/name`, `Skill.slug/name`,
  `(projectId, position)` milestones, `(milestoneId, position)` tasks,
  `(userId, projectId)` enrollment, composite PKs for saved/progress/joins,
  unique `Submission.projectEnrollmentId`, unique `SkillEvidence.submissionId`,
  unique `(submissionId, n)` revisions.
- CHECKs: level/mode/status/visibility, skill kind, enrollment status,
  task-progress status, workspace item kind/status, private ⇒ owner,
  estimated-hours range, exactly-one-subject on Submission/SkillEvidence,
  ≥1 URL on SubmissionRevision.
- FK delete behaviour follows existing conventions (cascade for owned
  children, SetNull for evidence→project so evidence survives).
- Indexes: visibility/status/category/level/owner/featured, join FKs,
  enrollment status, saved recency, progress status, item kind/position,
  evidence project.
- `Project.searchVector` generated weighted tsvector (A title,
  B category/slug, C summary/description) + GIN FTS and pg_trgm title
  indexes, migration-owned like B01 columns.

## Migration safety

Generated via `prisma migrate diff` against a **throwaway shadow database**
(never the test DB — B01 reset incident). Generated drops of B01
migration-owned FTS/trigram objects were stripped by hand; generated-column
SQL, indexes and CHECKs appended. Applied with `prisma migrate deploy` to
the test DB; no destructive statements, no data loss path.
