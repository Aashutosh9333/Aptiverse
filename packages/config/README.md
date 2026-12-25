# @aptiverse/config

Shared constants: `API_BASE_PATH`, `AUTH_BASE_PATH`, page-size defaults,
`RATE_LIMITS` defaults, `SUPPORTED_ROLES`/`isRole`/`canReview`, dev ports, body limit.
Values only — no `process.env` access, so it stays browser-safe.

Also hosts `tsconfig.base.json` (exported as `@aptiverse/config/tsconfig.base.json`),
currently a copy of the root `tsconfig.base.json`. Packages extend it; apps still
extend the root file until the coordinator migrates them.
