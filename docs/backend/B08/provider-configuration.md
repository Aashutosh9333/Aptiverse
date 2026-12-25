# B08 Provider Configuration
- Email: `RESEND_API_KEY` + `EMAIL_FROM` (verification, reset, change-email,
  OTP). Without them: dev logs labelled links locally; production reports
  delivery unconfigured and never logs codes.
- Google: `GOOGLE_CLIENT_ID/SECRET`; GitHub: `GITHUB_CLIENT_ID/SECRET`
  (callback `/api/auth/callback/<provider>` on the web origin).
- Export storage: `EXPORT_STORAGE_DIR` (private, persistent volume in prod),
  `DATA_EXPORT_TTL_HOURS` (default 72).
- Deletion: `ACCOUNT_DELETION_GRACE_DAYS` (default 14) + operator cron
  calling `POST /api/v1/admin/account-deletions/process`.
- Push/passkeys/phone/LinkedIn: no provider configured; unavailable.
