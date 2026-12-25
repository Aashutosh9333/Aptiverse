import { defineConfig } from "vitest/config";

// Integration suite: real API subprocess + real PostgreSQL (test DB only).
// Run via `pnpm test:integration` with TEST_DATABASE_URL set. Kept separate
// from the unit config (root vitest.config.ts) so `pnpm test` stays fast
// and DB-free.
export default defineConfig({
  test: {
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: ["tests/integration/global-setup.ts"],
    // Tests share one API + DB and build on each other's state within a
    // file; run files sequentially to keep rate-limit/seed assertions sane.
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 240_000,
  },
});
