# B00 Architecture Decisions
1. **Modular monolith preserved.** Real domain code stays in `modules/phase2` until B01+ splits by domain; new cross-cutting code in `config/`, `middleware/`, `shared/`. 29 stub modules keep only `routes.ts` (501); 165 dead placeholder files deleted.
2. **Error contract backward-compatible:** `{success:false, error:"CODE", message, details?, requestId}` — `error` remains the string code existing frontend depends on; legacy detail fields spread top-level.
3. **No new runtime dependencies** for logging/rate-limiting/docs (in-house JSON logger, sliding-window limiter, dev-only spec server). Avoids lockfile/offline risk; revisit pino/Redis only at multi-instance scale.
4. **Rate limiter in-memory, per-instance** — documented limitation; `TRUST_PROXY` must be correct behind proxies.
5. **Shared packages ship TS source** (`transpilePackages` in Next; tsx/tsc in API). Zod peer `^3.25 || ^4` in validation (web Zod 3, API Zod 4), cross-major-stable API only.
6. **Prisma client lazy singleton** so API boots for health without DB/engine; auth adapter shares it.
7. **Test DB guard** (`assertTestDatabase`) refuses non-test database names before migrate/seed in integration setup.
8. **Better Auth native contracts preserved**; its built-in limiter left off to avoid double-limiting credential paths (ours covers them).
