# Deployment Requirements

Run migration deploy + seed; grant curriculum roles to real users (platform
admin via DB/roles API); demo accounts stay opt-in and off in production.
Production gates before real content operations: object storage + malware
scanning for assets, a background worker for scheduled publishing (until
then operator process-due), email/push delivery for review notifications
(in-app only now), Redis rate limiting for multi-instance, CDN/cache purge
policy for published assets. No new env vars; no paid services. AI provider
(B17) and code execution (B16) remain unavailable and labelled.
