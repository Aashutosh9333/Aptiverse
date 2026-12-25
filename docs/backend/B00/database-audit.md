# B00.02 Database Audit (Critical)
24 models audited. Already sound: unique enrollment/progress/claim/revision/evidence, composite PKs for saved/bookmark/collection-item, cascades from User.
Fixed (migration `20261224120000_b00_foundation_hardening`, non-destructive): 10 indexes + Account unique(providerId,accountId); ReviewFeedback.author FK (Cascade); Submission.reviewer explicit SetNull; updatedAt on 7 models.
Race fixes in code: claim P2002→409, submission-id collision retry, atomic note revision updateMany.
Risks: FK/unique creation fails cleanly (rollback) if orphan/duplicate rows exist — pre-check query in migration header. Status fields remain free strings (enum migration deferred to domain phases). ReviewFeedback append-only, no updatedAt by design.
Verified: prisma validate/format/generate PASS; migrate deploy to dev+test sandbox DBs PASS; seed twice idempotent (4 paths/5 topics/12 resources/5 tasks). ER + data dictionary: docs/database/.
