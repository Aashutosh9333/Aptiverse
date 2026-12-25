# Security and Privacy

RBAC + resource checks on every curriculum route; drafts 404/invisible to
learners; answer keys/private tests/reference solutions never in learner or
export DTOs; strict Zod (mass assignment rejected); executable markup
rejected; safe external URLs (no private IPs, no credentials) and resources
are never fetched server-side (no SSRF); SVG sanitized + CSP/nosniff;
sensitive-write rate limits on publish/review/import/generate/asset/attempt;
transactions + unique backstops; audit append-only with restricted metadata
(ids/versions/counts, no documents/answers); notifications content-free and
deduped. Content is free; no paywall fields exist.
