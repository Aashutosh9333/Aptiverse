# B12 Frontend ↔ Backend Mapping (P33/P34)

P33 feed: GET feed/overview/categories/tags + POST threads (composer,
six modes, poll attach, code snippet, draft) + bookmark/follow/
subscription actions + me/stats|following|bookmarks sidebar data.
P34 thread: GET threads/:idOrSlug (detail+posts tree+poll+related),
posts create (answer/comment/reply), votes, accepted-answer, poll vote/
close, edit + history, report, attachments, moderator pin (announcement
flag)/lock/restrict/remove/restore.

Accepted frontend vocabulary: subscription `all|answers|mentions`
(+aliases), post kind lowercase/`reply`, poll and codeSnippet shapes as
contracted, aggregate wrappers overview/me/stats/me/following/history.
ThreadCard/ThreadDetail/Post/Poll DTOs match the contract field-for-field
(additive extras: announcement, restricted, publishedAt, editedAt,
attachments, achievementCodes, hidden on blocked tombstones).
