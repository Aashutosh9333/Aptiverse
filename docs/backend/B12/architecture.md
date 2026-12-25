# B12 Architecture — Community / Discussions (P33/P34)

Base `/api/v1/community`. Express module `apps/api/src/modules/community/`
(`core.ts` pure rules, `service.ts` DTOs/ledger/notifications/mentions,
`routes.ts` HTTP, `seed-data.ts` reference data). PostgreSQL is
authoritative; denormalized counters (score/answerCount/commentCount/
viewCount) are maintained in the same transaction as their source rows.

## Modes
Exactly six: `question | discussion | article | showcase | code-feedback |
resource`. A poll is an attachable feature on any mode (one per thread).
An announcement is a moderator-pinned discussion (`pinned + announcement`
flag, `community.announce` permission) — never a seventh mode. The API
rejects `poll`/`announcement` as a thread `type` (422, DB CHECK too).

## Models (22 new, 195 → 217)
DiscussionCategory, CommunityTag, DiscussionThread, DiscussionThreadTag,
DiscussionRevision, DiscussionPost, DiscussionPostRevision, ThreadVote,
PostVote, AcceptedAnswerHistory, DiscussionBookmark,
DiscussionSubscription, TopicFollow, DeveloperFollow, DiscussionPoll,
PollOption, PollVote, CommunityReputationEvent, DiscussionMention,
DiscussionViewDaily, DiscussionAttachment, DiscussionModerationEvent.
`ContentReport` gained `targetThreadId`/`targetPostId` (B10 queue reuse).

CommunityTag is its own namespace: tags like "career"/"beginner" are not
technologies, and tag following must not pollute the B02 Technology
catalogue (Technology stays project-only).

## Visibility
Public reads (optionalAuth): published/archived + unrestricted only.
Drafts author-only; removed/deleted/restricted author+moderator only
(indistinguishable 404). Archived is readable, closed to new posts.
Locked blocks posts and author edits; votes/poll votes still allowed.
Blocked pairs: each other's content is excluded from feed/search/
overview/related, posts are tombstone-hidden in threads, and
mentions/follows between the pair are refused. Direct thread read of
public content remains possible by deliberate navigation.

## Participation
Full (non-anonymous) account required; active B10 `RESTRICT_CONTENT`/
suspension or B04 profile restriction blocks participation (409/403).
Guests read public content only.

## Search
FTS: weighted generated `searchVector` (title A, searchText B,
summary+body C) + GIN + title trigram, parameterized `websearch_to_tsquery`
(B01 pattern). Community `/search` + suggestions, feed `q`, and a new
`discussion` branch in B01 global search (incl. title suggestions) —
published/archived unrestricted only in every branch.

## Notifications / realtime
Existing `Notification` model, B08 preference-gated (`community.*` types
map to the community category), deduped by key: reply, answer, mention,
accepted, subscription (level-aware: all/answers/mentions/none),
follower new-thread, achievement, moderation. Realtime emits go through
the B07 per-user broadcaster seam (`community:post-created`,
`community:poll-updated`, `notification:created`) after persistence; no
second socket server, no global room. Missed emits reconcile via REST.

## Achievements
B01 infra: `community_thread_created` / `community_answer_submitted` /
`community_answer_accepted` activities + deterministic defs
(first_discussion, first_answer, first_accepted_answer,
five_accepted_answers) in `UserAchievement`, notified on unlock.
Milestone markers only — not reputation, not skill evidence.

## Attachments
`POST /threads/:id/attachments` (author, raw body + `x-file-name`,
sniffed allowlist via B11 validator, 5MB, max 10) behind the B04 local
storage adapter seam; authorized download with nosniff. Production gate:
object storage + malware scanning (same documented limitation as
B04–B07/B11 local adapter).

## Frontend vocabulary accepted
Subscription levels `all|answers|mentions` (+ `ALL_ACTIVITY` etc aliases)
map to the stored enum (`all|answers|mentions|none`). Post `kind` is
case-insensitive; `reply` maps to COMMENT. Poll create
`{question,options:[string],selectionMode,closesAt}` and codeSnippet
`{language,code,filename?}` as contracted. Aggregate wrappers:
overview `{stats,trending,categories}`, `me/stats`, `me/following
{tags,users}`, history `{revisions:[...]}`.
