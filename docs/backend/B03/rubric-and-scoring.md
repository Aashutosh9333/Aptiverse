# B03 Rubrics & Scoring

Two versioned rubrics (v1, published, immutable):
- **Contribution** (`rubric-contribution-v1`): AC-01…AC-10 required
  (requirements, code quality, design, responsive, accessibility, edge cases,
  no regressions, performance, tests, documentation) + 2 optional.
- **Project** (`rubric-project-v1`): PC-01…PC-10 required (functional
  requirements, architecture, data/API, UX, error handling, security,
  testing evidence, repository, deployment, summary) + 2 optional.

Scoring is deterministic: `total = Σ(score/maxScore × weight) / Σ(weight) × 100`
over **required** criteria only. A criterion passes only at full score.
Optional criteria are reported separately and never block or rescue
acceptance. Threshold is 100 and all required must pass — exactly the
pre-B03 "10/10 boolean criteria" rule, now named/versioned. Requests pin the
rubric version they were created under; a rubric change is a new version.
Admin rubric authoring is a later phase; B03 exposes read endpoints only.
