# Reporting & Taxonomy

13 categories (spam, harassment, threat, fraud, impersonation, privacy,
copyright, misleading_job, inappropriate, malicious, educational,
security, other) with default priorities; 9 target types (user,
organization, job, portfolio, resource, project, message,
learning_topic, submission); 8 policies `POL-*` v1.0; 9 decision types;
10 enforcement kinds. Category ≠ violation: an allegation is not proof.
`POST /api/v1/reports` checks target existence/visibility/participation,
blocks self-report, dedupes reporter+target+category+UTC-day (SHA-256),
rate-limits 20/15min, and raises case priority at threshold only —
never auto-enforcement. Reporter identity is redacted in case views and
never exported. `GET /reports/mine` for reporters.
