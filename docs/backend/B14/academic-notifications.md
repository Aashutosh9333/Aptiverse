# Academic Notifications

## Mechanism
B14 reuses the B03/B08 `Notification` system via the existing preference-gated, deduped `notifyTx` helper. No parallel academic notification store, no new delivery channel. Email/push delivery remains whatever the platform has configured — B14 adds in-app notifications only, and email is not configured for invitations either.

## Content-minimal rule (normative)
Notification text never carries grades, points, feedback, submission bodies, attendance detail, or other academic-record content. A grade release notifies that a grade was released, not what it is; the student must open the authenticated gradebook to see it. This prevents academic data leaking through notification previews, lock screens, or forwarded digests.

## Events notified
Membership/invitation lifecycle, assignment publication/deadline-relevant changes, submission/grading/release events, announcements, discussion activity, calendar events, and completion issuance/revocation — each scoped to the relevant cohort/institution members and deduped so bulk operations (e.g. bulk enrollment, grade release for a cohort) do not spam duplicate notifications.

## Links
Notification hrefs point at `/institutions/:orgId/...` paths (P37/P38 frontend routes). If frontend routing changes, hrefs must be remapped in one place rather than per notification type. Recipients are always resolved from current membership/roster at send time; removed/suspended members are not notified about tenant content.
