# Student Data Governance

## Data classes
Academic records (grades, feedback, submissions, attendance, completion), membership/roster data, discussion/message content, and audit trails. All are tenant-scoped; none is public by default, and cohort content is excluded from public search/feed surfaces.

## Access principles
- Least privilege by scoped role: mentors see no grades/attendance; teaching assistants grade but cannot release; program coordinators read grades/attendance but do not write them; observers are read-only and cannot post.
- Students access only their own academic records (`*.own` permissions); peer records are denied even within a cohort.
- Member emails only with `institution.members.manage`.
- Grade confidentiality: released-only student visibility; notifications and audit metadata never contain points/feedback/submission bodies.
- Exports (gradebook CSV, reports) are permission-gated and audited; bulk enrollment handles emails as invitation addresses only and creates no accounts/passwords.
- Verification documents are references, never fetched.

## Retention and history
Roster history, submission revisions, grade revisions, and completion records (including revoked) are retained append-only. Archive ≠ delete. B14 provides no hard-delete/erasure workflow for academic records — institutions with legal erasure duties need a platform-level process that does not exist yet; this gap must be stated, not papered over.

## Minors — safeguarding gate
B14 does not implement minor-specific safeguarding (guardian consent, age gating, restricted messaging/discussion rules, enhanced moderation). **Institutions serving minors must not onboard student cohorts until a safeguarding design is approved and built.** This is a documented launch gate, not a footnote: the generic roles/permissions above were designed for adult learners.
