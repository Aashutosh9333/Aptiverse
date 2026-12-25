# B18 Phase 3 — Code Quality / Tech Debt

## TypeScript strictness (verified)

- `strict: true` in root `tsconfig.base.json` and `packages/config`
  base; all apps/packages extend one of them. `skipLibCheck: true`
  (pragmatic; noted).
- `any` usage is minimal: API 3 hits (`lib/auth.ts` cached auth instance
  with eslint-disable, `shared/logger.ts`, `profiles/core.ts`), web 0.
  `@ts-ignore/@ts-expect-error`: 0 in API (2 eslint-disable comments).
- API typecheck passes (with 4 GB heap — phase-02). Web/packages
  typecheck not re-run in part 1 (coordinator gate).

## 501 stub register — 32 reachable (owner / reason / gate)

All remaining stubs now return the standard envelope
`{success:false, error:"NOT_IMPLEMENTED", message, requestId}`.
Removed in part 1: 6 shadowed/dead stubs + 2 AI stubs (now 503
`AI_UNAVAILABLE`, phase-13). Gate = what must exist before implementing.

| Route(s) | Owner module | Reason still stub | Gate |
|---|---|---|---|
| `DELETE /claims/:id`, `POST /claims/:id/submissions` (2) | claims (B02/B03 surface) | Claim lifecycle implemented via projects/reviews paths; these legacy shapes never built | Decide: implement or delete legacy shapes + OpenAPI |
| `DELETE/POST /evidence/:id/grants[/:grant]` (2) | evidence (B03) | Grant sharing model not built (visibility read/write are real) | Privacy design for evidence grants |
| `POST /exercises/:id/attempts` (1) | exercises (B09) | Attempts live under curriculum assessments | Confirm duplicate of B09; likely delete |
| `POST /files/upload-intents` (1) | files | No object-storage upload-intent flow; uploads are module-local | Object storage decision (part 2/3 infra) |
| `GET /home` (1) | home | Dashboard/home aggregation served by other endpoints | Confirm unused; likely delete |
| `POST /integrations/github/webhook` (1) | integrations | No GitHub App/webhook secret handling | Webhook signature verification design first — do not implement unsigned |
| `POST /internal/outbox-tick` (1) | internal | No outbox/worker tick endpoint; jobs are operator/lazy | Worker/scheduler decision; must be authenticated/internal-only if built |
| `PATCH /invitations/:id` (1) | invitations | Invitation accept/decline flows exist per-module | Confirm legacy; likely delete |
| `manage/*` (9) | manage (pre-B09 scaffold) | Superseded by B09 curriculum studio APIs | Delete scaffold or map to B09; biggest stub block |
| `GET /p/:handle` (1) | p (B04) | Public portfolio served by profiles routes + Next page | Confirm duplicate; likely delete |
| `pages/*` (4) | pages | Workspace pages model not built | Multi-workspace product decision |
| `revisions/*` (3) | revisions (B03) | Revision flows live in reviews/projects | Confirm legacy; likely delete |
| `PATCH /tasks/:id`, `POST /tasks/:id/claims`, `POST /tasks/:id/threads` (3) | tasks (B02) | Read paths real (phase2); write shapes not built | Contribution-task write design |
| `GET /workspaces/:id/pages`, `POST /workspaces` (2) | workspaces | Multi-workspace not built; legacy notes hardened in part 1 | Multi-workspace product decision |

Recommendation for coordinator: most of these are **delete-or-decide**, not
build. Deleting a stub also means deleting its OpenAPI entry (they are
currently documented as if real — phase-05).

## TODO / placeholder classification

- 62 TODO/FIXME hits in 44 files. Breakdown: seed/starter-code TODOs for
  learners (intentional), a placeholder-detection regex in career core
  (intentional), and **25 web files whose first line is a TODO and which
  export null components**: 15 `apps/web/src/components/ui/*` primitives
  (Avatar…Tooltip) + 10 project catalogue/workspace component shells.
  No imports of `@/components/ui/*` were found by static grep — treat as
  dead-code candidates, confirm with a real build/knip-style pass in
  part 2/3, then delete. They contradict "zero placeholders" claims if
  counted as implemented UI; they are not reachable UI.
- P01–P40 dead-interaction audit: static checks only in part 1 — no
  `href="#"`, no no-op `onClick={() => {}}`. A true interaction audit
  (every button/dialog/menu does something real or is labelled) needs the
  running app and belongs to parts 2–3/e2e.

## Dependencies / SBOM (inventory; audit not run)

65 direct dependency entries across 10 `package.json` files; ~938
lockfile package entries. Notable:

- Exact pins where it matters: `better-auth@1.7.31`, `@prisma/client` +
  `prisma@6.19.0`, `pdf-lib@1.17.1`, `pdfjs-dist@4.10.38`, Tiptap `3.35.3`.
- **Zod major split**: API `zod@^4.6.7`, web + validation `zod@^3.25.0`
  (validation peer allows both). Schemas shared across the boundary must be
  tested against both majors; converge on one major in part 2/3.
- Caret ranges elsewhere (`next@^15.5.0`, `express@^5.1.0`, `react@^19.0.0`)
  — lockfile is the real pin; CI uses `--frozen-lockfile` (verified in
  `.github/workflows/ci.yml`).
- `pnpm audit` / SBOM generation: **open**. Add to CI (audit + CycloneDX
  SBOM artifact) in part 2/3; do not claim a clean audit until it runs.

## Other tech debt (open, ranked)

1. Status fields are free strings (0 Prisma enums) with DB CHECK
   constraints added per-module; a shared status-registry would prevent
   drift, but mass-migrating to enums is high-churn — document per-module
   vocabularies instead.
2. `FILE_TREE.txt` stale (phase-01).
3. Runner→API source import coupling (phase-02).
4. Regex-based HTML sanitizer (`shared/security.ts`) is defence-in-depth
   for plain-text fields, not a real HTML sanitizer — part 1 widened tag/
   handler coverage, but any future rich-HTML rendering must use a proper
   sanitizer (e.g. DOMPurify) + CSP, not this.
