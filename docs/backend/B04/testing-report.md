# B04 Testing Report

Baseline B03: unit 63 / integration 64 / e2e 20.

- Unit (`tests/unit/b04-portfolio.test.ts`, +10): handle
  normalization/reserved/problems, visibility precedence incl.
  restriction/ban override, 3-level labels, snapshot search text bounds,
  media magic-byte validation/dimensions/metadata stripping.
- Integration (`tests/integration/b04-portfolio.test.ts`, +15, real
  PostgreSQL + API subprocess): handle availability/reserved/concurrent
  claim race/rename 308 + reservation; draft-vs-publish snapshot semantics,
  history, unpublish; private vs unlisted (+sitemap/search exclusion);
  search inclusion + draft-text exclusion; restriction override;
  skill levels 1→2→3 and revocation drop with snapshot override;
  cross-user evidence 404; guest editor 401, cross-user item 404, stale
  version 409; reorder exact-set; records/social validation +
  self-reported; analytics dedupe/bot/owner exclusion; contact/report
  storage; media upload validation, metadata stripping, publish-gated
  serving.
- E2E (`tests/e2e/b04-portfolio.spec.ts`, +7, network-fulfilled API):
  P18 guest sign-in/no sample, signed-in editor labels, P19 published,
  private/unpublished/not-found states, mobile+dark no overflow.

Final: unit 73/73, integration 79/79, e2e 27/27 (baseline 63/64/20;
+10/+15/+7). Lint, typecheck (8 turbo tasks), Prisma validate and solo
production build all pass.
