# B06 Privacy Model

- Draft applications are org-invisible; only submitted material the
  candidate consented to share is reviewable. Snapshot vs current profile
  are distinguished; live evidence revocation overrides verified display.
- Viewer: summary-only candidate rows, aggregate analytics, no contact/
  documents/notes/evaluations/feedback/offers/compensation.
- Interviewer: scoped review; documents only with team grant or interview
  participation; offers invisible.
- Notes/evaluations/feedback/internal stage notes never reach candidates.
  Notifications contain no note/evaluation/feedback content.
- Documents: private storage, short-lived signed links, org access
  audit-logged, PDF preview inline only with CSP sandbox + nosniff +
  no-store; content-type from stored metadata; no permanent public URL.
- Export: minimal PII only (no email/phone/resume/notes/evaluations).
- Protected attributes: screening questions, tags and criteria reject
  protected-attribute terms; candidate search/sort never uses protected
  attributes; skill filter matches represented portfolio skills and states
  absence does not prove the candidate lacks the skill.
- Audit metadata is sanitized (password/token/secret/resume/phone-like
  keys stripped, values bounded). No legal/retention compliance claim is
  made; deletion/retention policy is a production decision (see
  security-and-privacy.md).
