# B03 Authorization Policy

Identity only from the Better Auth session; client ids/roles never trusted.

| Action | Who |
|---|---|
| Queue/assigned/completed/summary/analytics/activity/preferences | reviewer/admin (403 `REVIEWER_ONLY`, guest 401) |
| Request detail / history / revisions | contributor (own) or reviewer/admin; others 404 |
| Claim | eligible reviewer (not own work, available, under capacity) |
| Assign another reviewer | admin only (self-assign = claim) |
| Start/draft/criteria/draft-feedback/decision | assigned reviewer only (409 `ASSIGNED_TO_OTHER`) |
| Release/reassign | assignee or admin |
| Cancel | contributor (own) or admin, before decision |
| Expire request | admin, unclaimed + past due |
| Feedback response | contributor (own, published only) |
| Feedback resolve | author or admin |
| Rubrics read | any signed-in user |

Draft reviews/feedback are private to the author (contributor and other
reviewers never see them; published atomically on decision). Notifications
carry no draft content and only internal hrefs. All writes are Zod-bounded,
sanitized, rate-limited (sensitive limiter), and transactional.
