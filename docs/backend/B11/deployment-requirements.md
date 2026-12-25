# B11 Deployment Requirements

> **Legal status:** policy technical implementation is not legal approval. Seeded policies are legally unreviewed drafts and are not production-approved. Unsupported features are not operational.

- PostgreSQL migration deploy + seed (idempotent) before API rollout.
- No new runtime secrets. Email notifications require the existing
  provider env; without it, email is honestly reported unsent.
- Production blockers before real users: legally reviewed policies +
  operator details; malware scanning + object storage for attachments;
  background worker for notification fan-out beyond bounds; retention
  schedule approval; status-page ownership/on-call process.
- Verify publish permissions are granted only to intended publishers;
  MFA enrolled for policy publishers.
