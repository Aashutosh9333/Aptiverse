# B04 Skill Verification Model (3 levels, everywhere)

1. **Self-reported** — user claim only (`PortfolioSkill.claimedLevel` is a
   claim, shown separately from verification).
2. **Learning-backed** — real activity: project enrollments using the
   skill, contribution submissions (submitted/under-review/
   changes-requested/accepted), completed lessons / correct quizzes in
   mapped learning paths (javascript→JavaScript; react→React+JavaScript;
   full-stack-pern→PostgreSQL/Express/React/Node.js;
   postgresql→PostgreSQL+SQL).
3. **Verified evidence** — accepted work with reviewer evaluation:
   non-revoked `SkillEvidence` whose B03 decision is ACCEPTED (or legacy
   pre-B03 evidence with accepted submission). Skills come from the
   contribution task or required project skills.

Rules: verification is always derived at read time
(`modules/profiles/core.ts`), never stored, never client-set (no badge
field in any API). Revocation drops level 3 → 2 (learning signals remain)
or 1. External projects/contributions/records/social links are
self-reported; achievements are milestone markers, never evidence.
Claimed proficiency and demonstrated verification stay separate in UI,
API DTOs and docs. Evidence verifies the reviewed revision only — no
expert-certification claim.
