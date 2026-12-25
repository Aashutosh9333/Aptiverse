# Privacy Model

Drafts private to candidate (org transition on draft = 404). Public
job/company DTOs are allowlists: no recruiter notes, other applicants,
candidate contact, private org data, confidential screening config.
Timeline selects candidate-visible fields only; internalNote never
serialized to candidates. Portfolio/evidence/projects shared only by
explicit per-application selection + consent; nothing auto-shared;
revoked evidence cannot be selected and stops displaying as verified.
Meeting URLs only to the candidate + authorized org members.
Notifications contain no confidential payload. Retention: submitted
applications/snapshots/history retained as hiring records; drafts and
unattached documents deletable by candidate; account deletion cascades
candidate rows (FK cascade) — org-side retention policy is B06/B14.
Search indexes only published job text; candidate data never indexed.
