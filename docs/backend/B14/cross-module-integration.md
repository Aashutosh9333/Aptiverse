# Cross-Module Integration

B14 integrates by reuse, not by copying subsystems:

- **B05/B06 Organizations/Recruitment**: institution = organization + capabilities + profile; invitations extended, not forked; `member` role value sits outside `ORG_ROLES` so institution members gain no hiring access; recruitment roles never clobbered in dual-capability orgs.
- **B02/B03 Learning**: curriculum/progress read `LearningPath/Course/Topic/Enrollment/TopicProgress/QuizAttempt/Project/ProjectEnrollment/Resource` directly; academic assignments are distinct from contribution tasks and review assignments; quiz answer keys never read.
- **B07 Messaging**: one GROUP `Conversation` per cohort (unique `cohortId`); roster-at-creation participants, no auto-sync on roster change (limitation).
- **B12 Community**: cohort discussions are `DiscussionThread` + `cohortId`, excluded from feed/search/bookmarks/contributions/counts/author stats/global search (`cohortId IS NULL` everywhere); internal archived `cohort-discussions` category.
- **B03/B08 Notifications**: preference-gated deduped `notifyTx`; content-minimal academic notifications.
- **B10 Admin/Authorization/Audit**: platform verification decision via `admin.organizations.verify` + `withAdminActor`; tenant audit on the hash-chained `AdminAuditLog` scoped by `metadata.organizationId`; institution and platform permissions never imply each other.
- **Frontend P37/P38**: real API when authenticated; labelled demo preview for guests; no sample fallback when authenticated; mock only from demo seed. Surfaces without a backend contract (projects/teams, quiz-assessment UI, reviews, career/placements/skills, support plans) render gated empty states.
- **B13 Research**: **integrated (B13 build)**. Institution/department/cohort collections are B13 `ResearchCollection` scopes; `GET /institutions/:orgId/research` returns visible collections. See research-integration.md.
- **B18**: full cross-module regression deferred there by plan; B14 checks are build-level (see `testing-report.md`).
