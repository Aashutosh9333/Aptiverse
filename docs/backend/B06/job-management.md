# B06 Job Management

Reuses the B05 lifecycle: DRAFT → PUBLISHED ⇄ PAUSED → CLOSED → ARCHIVED,
reopen from CLOSED. Create/edit (`jobs.create`/`jobs.edit`) is split from
publication (`jobs.publish`); suspended orgs cannot mutate. Every create/
edit/publication writes a `JobRevision` + audit row; pipeline and default
evaluation criteria are ensured lazily/idempotently.

Fields include department, category, location, workplace/employment type,
experience, salary range/currency/period/visibility, positions (vacancies),
deadline, required/preferred skills, responsibilities/requirements/
benefits. Org job list is scope-filtered for manager/interviewer/viewer,
supports status/department/search, and returns application/awaiting/hired
counts via groupBy (no N+1).

Duplicate creates a draft copy of job/skills/screening questions/optional
team with deadline cleared — **no candidates, applications, evaluations or
offers are copied**. Preview is member-only with screening/team/application
counts. Closing/archiving preserves applications.

Screening questions: CRUD + reorder in DRAFT only; edits increment
`version`; answers keep prompt/type snapshots so published-job history is
stable. Sensitive/protected-attribute questions are rejected by
word-boundary term screening (work-authorization wording allowed).
