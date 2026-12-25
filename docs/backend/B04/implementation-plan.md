# B04 Implementation Plan — Portfolio & Public Profile Engine

Order (each step verified before the next, B00 module standard):

1. Audit P18/P19 → frontend-backend-mapping.md. ✅
2. Schema: 18 new models (51 → 69), additive migration
   `20261224400000_b04_portfolio_profiles`, check constraints, partial/
   visibility indexes, generated tsvector over published search text.
   Throwaway shadow DB for `migrate diff` (never the test DB).
3. Shared core (`modules/profiles/core.ts`): handle rules, visibility
   precedence, 3-level skill derivation, aggregation, snapshot build,
   public DTO builder with live eligibility filtering.
4. Modules: `profiles` (handle/profile/public/search-facing),
   `portfolio` (editor aggregate, sections, skills/projects/contributions/
   evidence, publish lifecycle, analytics, media), `professional-records`
   (education/experience/certifications/social links/resume data).
5. Search: register `profile` type + suggestions; P13 tab.
6. Seed: demo profiles only inside opt-in demo accounts; verified demo
   content only from real accepted reviews (none fabricated); idempotent.
7. Frontend P18/P19 real (TanStack Query + Zustand UI state), SEO
   (metadata/canonical/OG/JSON-LD/sitemap/robots), mock files deleted.
8. Contracts/OpenAPI/ER/dictionary/docs; unit+integration+e2e; solo build.

Key decisions:
- Draft = normalized rows; publish = immutable JSON snapshot + history row
  in one transaction. Public reads use the snapshot but re-check live
  eligibility (revocation, evidence/project/contribution visibility,
  restriction, privacy) on every request — snapshots never override privacy.
- Skill verification is always derived, never stored as a badge:
  1 Self-reported (claim), 2 Learning-backed (real learning/project/
  contribution activity), 3 Verified evidence (accepted + reviewer-evaluated,
  not revoked). See skill-verification-model.md.
- Handles stored normalized lowercase; DB unique is the race backstop;
  old handles redirect for 365 days and cannot be claimed by others.
- Media: validated raw uploads, metadata stripped, files on disk via a
  storage adapter (dev); production object storage documented, no paid
  service, no large binaries in PostgreSQL.
- Analytics: daily aggregates only; dedupe via daily-salted HMAC receipt
  hashes (no raw IP/UA stored, no fingerprinting, no fabricated uniques).
