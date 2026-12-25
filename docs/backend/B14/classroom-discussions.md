# Classroom Discussions

## Model: reuse, with a hard privacy boundary
Cohort discussions are B12 `DiscussionThread` rows with a nullable `cohortId` — no forked forum. Replies/votes use the existing community thread endpoints. The boundary is enforced everywhere a public surface reads threads: community feed/search/bookmarks/contributions (`publicWhere`), full-text id lookup, category/tag counts, overview contributor counts, author stats, and global search + suggestions SQL all filter `cohortId IS NULL`. A cohort thread can never leak into public discovery.

## Endpoints and access
- `GET/POST /cohorts/:cohortId/discussions` — list/create cohort-private threads.
- Read/post permissions: `institution.discussions.read` / `.post` in cohort scope. Students and staff post; observers read only; mentors post. Direct thread read: author/moderator via the B12 core predicate, plus active cohort members via route lookup; everyone else gets 404.
- Cohort threads live in an internal `cohort-discussions` category with status `archived` in the B12 domain, so the category never lists publicly and cannot be selected for public threads.

## Announcements vs discussions
`CohortAnnouncement` (CRUD `/cohorts/:cohortId/announcements`, pin via PATCH `pinned`) is the staff-to-cohort broadcast channel, distinct from B10 `PlatformAnnouncement`. **Limitation**: announcements are cohort-scoped only in B14 — there is no institution-wide announcement broadcast yet.

## Messaging
`POST /cohorts/:cohortId/conversation` idempotently creates one B07 GROUP conversation per cohort (`Conversation.cohortId` unique); thereafter B07 messaging endpoints apply. Participants are the active roster at creation; later roster changes do not auto-sync participants (documented limitation).
