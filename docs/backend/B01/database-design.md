# B01 Database Design
Migration `20261224180000_b01_search_analytics` (non-destructive, additive only).
New models: SearchHistory, SearchEventDaily, LearningActivity, LearningGoal,
UserAchievement. Not added: UserSkillProgress (derivable), saved-search alerts
(local-labelled), learning-time sessions (no measured source).
Indexes: history (user,lastSearchedAt)+unique(user,normalizedQuery); aggregate
unique(normalizedQuery,day)+(day,searchCount); activity unique(user,idempotencyKey),
(user,occurredAt), (user,type,occurredAt); goals (user,status); achievements
unique(user,code)+(user,earnedAt); status indexes on LearningPath/Topic/ContributionTask.
FTS: weighted generated tsvector (A title, B keywords, C description) + GIN on
LearningPath/Topic/Resource/ContributionTask/Note; pg_trgm GIN title indexes on the
four public tables (prefix/typo signal — justified, built-in extension, no paid service).
`aptiverse_join_text(text[])` immutable wrapper enables array keywords in generated columns.
Timestamps UTC; day bucketing in request IANA timezone at query time; SearchEventDaily.day
is a UTC date bucket. ER: docs/database/er-diagram.md; fields: docs/database/data-dictionary.md.
