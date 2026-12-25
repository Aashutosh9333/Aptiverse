# Announcements

Draft/scheduled/published/archived; audiences all/learners/
organizations/reviewers/admins; audience-filtered public list; config
kill switch (`notifications.announcementsEnabled`); version checks;
audit. Publish delivery is deduped by notification dedupe key and
bounded to 1,000 users per transaction for all/learners audiences —
larger audiences need the future worker; this bound is stated, not
hidden. Scheduled publication is operator-triggered via the
announcement-publish job (no worker yet).
