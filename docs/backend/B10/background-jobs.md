# Background Jobs

Allowlisted operator-triggered jobs only — there is NO background
worker deployed, stated accurately in UI and health. Jobs:
enforcement-expiry, announcement-publish, export-expiry,
account-deletion-due, scheduled-publication (count-only visibility),
notification-digest (unavailable: run recorded failed with
JOB_UNAVAILABLE, never simulated). Unknown job keys rejected. Runs
recorded in OperationsJobRun with attempts; retry increments attempts;
audited; idempotent processors; no arbitrary job/SQL/shell. Legacy job
decision returns 409 `USE_JOB_RUN`. Operators must schedule runs
externally until a worker exists.
