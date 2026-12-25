# B08 Data Export
Sections: profile, preferences, progress, goals, notes, resources,
projects, submissions, reviews, evidence, portfolio, applications,
messaging (own sent messages + conversation ids), security (events,
provider names, lifecycle). JSON or flat CSV, bounded (5000 rows/section,
500 conversations), recent-auth, max 5/day, private file storage
(`EXPORT_STORAGE_DIR`, mode 0600, path-confined), owner-only download with
no-store, TTL expiry (default 72h, lazy sweep), delete, audit events.
Excluded by construction (explicit selects): password hashes, OAuth
tokens, TOTP secrets, recovery codes, session tokens, recruiter-private
notes, moderation internals, other users' private data. No legal/
portability compliance claim.
