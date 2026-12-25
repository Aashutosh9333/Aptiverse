# B13 Research — Discussions

Paper discussions reuse B12 wholesale: `DiscussionThread` gained a
nullable `researchPaperId` FK (SetNull, indexed); no new discussion
models.

## Surface
- `POST /papers/:id/discussion` — start a thread on a paper
  (B12 `assertCanParticipate` rules apply).
- `GET /papers/:id/discussions` — threads for the paper.

Discussions are public and metadata-only: a thread references the
canonical paper, never a user's library row, annotations, notebook
or uploaded PDF. Moderation, votes, reports and notifications are
the B12/B10/B07 machinery unchanged. Reporting a paper itself goes
through `POST /papers/:id/report` (B10 `ContentReport`,
`targetType: "research_paper"`).
