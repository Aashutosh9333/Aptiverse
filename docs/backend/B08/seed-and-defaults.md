# B08 Seed & Defaults
Defaults: SYSTEM theme, English, Asia/Kolkata, editor 14/tab2/wrap,
private profile/portfolio/email/location, recruiter discovery off,
notifications in-app on / email reviews+career+security / push off,
quiet hours off 22:00–07:00, digest off, lifecycle active. Migration
backfill + `ensureSettings` upserts are idempotent and never overwrite;
seed calls `ensureSettings` for existing users. No fabricated MFA,
connected accounts or production data is seeded.
