# B12 API Reference (summary)

Full contract in `docs/api/openapi.yaml` (tag: Community; 43 paths /
53 operations added; totals 582 unique paths / 699 operations).
Base `/api/v1/community`; exact DTOs: ThreadCard, ThreadDetail
(+body/codeSnippet/projectId/subscribedLevel/permissions/
reputationOfAuthor/attachments), Post (nested replies, tombstones),
Poll (options with votes/percent, myOptionIds, closed).

Reads (optionalAuth): categories, tags?q, feed (tab/category/type/tag/q/
cursor/limit), search, search/suggestions, overview, threads/:idOrSlug,
threads/:id/history, threads/:id/posts, threads/:id/poll,
users/:userId/contributions, attachment download.
Writes (requireAuth): threads create/patch/publish/archive/delete,
posts create/patch/delete, thread/post vote PUT+DELETE,
accepted-answer PUT+DELETE, polls vote/close, bookmark, subscription,
tag/user follow, me/following|bookmarks|stats, mentions/suggestions,
thread/post report, attachments upload.
Moderator: threads pin/unpin/lock/unlock/restrict/remove/restore,
posts remove/restore, admin/analytics.

Errors use the house shape `{success:false,error,message,requestId}`.
Notable codes: SELF_VOTE, SELF_FOLLOW, SELF_REPORT, BLOCKED,
ACCOUNT_REQUIRED, ACCOUNT_RESTRICTED, THREAD_LOCKED, THREAD_NOT_OPEN,
PARENT_NOT_IN_THREAD, ANSWER_NOT_IN_THREAD, NOT_AN_ANSWER, POLL_CLOSED,
UNKNOWN_CATEGORY, UNKNOWN_TAG, UNKNOWN_PROJECT, INVALID_CURSOR.
