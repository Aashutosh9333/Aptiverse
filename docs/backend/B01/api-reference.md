# B01 API Reference (summary)
Canonical: docs/api/api-reference.md + docs/api/openapi.yaml (53 paths / 60 ops).
Search: GET /api/v1/search, /search/suggestions, /search/trending,
/search/categories (guest OK; personal needs auth), GET/POST/DELETE
/search/history[/:id] (auth, private). Search rate limit: RATE_LIMIT_SEARCH_MAX
(default 120/min). Errors: INVALID_SEARCH, INVALID_SEARCH_HISTORY (422),
SEARCH_HISTORY_NOT_FOUND (404), UNAUTHORIZED (401), RATE_LIMITED (429).
Analytics (auth): GET /api/v1/analytics/me/{overview,activity,streak,
learning-time,courses,skills,quizzes,contributions,achievements}
?days=1..366&tz=<IANA>. Errors: INVALID_RANGE, INVALID_TIMEZONE (422).
Goals (auth): GET/POST /api/v1/goals, GET /api/v1/goals/:id/progress,
PATCH/DELETE /api/v1/goals/:id. Errors: INVALID_GOAL (422), GOAL_NOT_FOUND (404).
All errors keep the B00 body {success:false,error:CODE,message,requestId}.
