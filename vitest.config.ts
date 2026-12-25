import { defineConfig } from "vitest/config";

// Unit suite only: fast, no DB, no server (`pnpm test`).
// Integration tests live in tests/integration with their own config
// (`pnpm test:integration`, needs TEST_DATABASE_URL). See tests/README.md.
export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    testTimeout: 60_000,
  },
});
